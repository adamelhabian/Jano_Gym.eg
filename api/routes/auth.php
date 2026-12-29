<?php
/**
 * Jano Gym — Authentication Route Handlers (PHP 7.4+ compatible)
 */

function jg_auth_fetch_account_info(PDO $pdo, $accountId, $sectionId)
{
    $stmt = $pdo->prepare(
        'SELECT a.id, a.username, a.display_name, s.id AS section_id, s.slug AS section_slug, s.name_ar AS section_name_ar
         FROM accounts a
         INNER JOIN sections s ON s.id = a.section_id
         WHERE a.id = :account_id AND a.section_id = :section_id AND s.is_active = 1
         LIMIT 1'
    );
    $stmt->execute(array(
        ':account_id' => (int) $accountId,
        ':section_id' => (int) $sectionId,
    ));
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    return array(
        'account' => array(
            'id' => (int) $row['id'],
            'username' => $row['username'],
            'displayName' => $row['display_name'],
        ),
        'section' => array(
            'id' => (int) $row['section_id'],
            'slug' => $row['section_slug'],
            'nameAr' => $row['section_name_ar'],
        ),
    );
}

/**
 * Pure logic helpers (directly testable from CLI without exit())
 */
function jg_auth_login_logic(PDO $pdo, $username, $password)
{
    $u = trim((string) $username);
    $p = (string) $password;
    if ($u === '' || $p === '') {
        return array('ok' => false, 'status' => 400, 'message' => 'اسم المستخدم وكلمة المرور مطلوبان.');
    }

    $stmt = $pdo->prepare(
        'SELECT a.id, a.section_id, a.username, a.password_hash, a.display_name,
                s.slug AS section_slug, s.name_ar AS section_name_ar
         FROM accounts a
         INNER JOIN sections s ON s.id = a.section_id
         WHERE a.username = :username AND s.is_active = 1
         LIMIT 1'
    );
    $stmt->execute(array(':username' => $u));
    $row = $stmt->fetch();

    if (!$row || !password_verify($p, $row['password_hash'])) {
        return array('ok' => false, 'status' => 401, 'message' => 'اسم المستخدم أو كلمة المرور غير صحيحة.');
    }

    // Regenerate session ID to prevent session fixation
    jg_start_session();
    session_regenerate_id(true);
    $_SESSION['account_id'] = (int) $row['id'];
    $_SESSION['section_id'] = (int) $row['section_id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    $_SESSION['launch_epoch'] = jg_get_launch_epoch();

    return array(
        'ok' => true,
        'status' => 200,
        'csrfToken' => $_SESSION['csrf_token'],
        'account' => array(
            'id' => (int) $row['id'],
            'username' => $row['username'],
            'displayName' => $row['display_name'],
        ),
        'section' => array(
            'id' => (int) $row['section_id'],
            'slug' => $row['section_slug'],
            'nameAr' => $row['section_name_ar'],
        ),
    );
}

function jg_auth_change_password_logic(PDO $pdo, $accountId, $sectionId, $currentPassword, $newPassword)
{
    $curr = (string) $currentPassword;
    $next = (string) $newPassword;
    if ($curr === '' || $next === '') {
        return array('ok' => false, 'status' => 400, 'message' => 'كلمة المرور الحالية والجديدة مطلوبتان.');
    }
    if (strlen($next) < 6) {
        return array('ok' => false, 'status' => 400, 'message' => 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
    }

    $stmt = $pdo->prepare(
        'SELECT id, password_hash FROM accounts WHERE id = :id AND section_id = :section_id LIMIT 1'
    );
    $stmt->execute(array(
        ':id' => (int) $accountId,
        ':section_id' => (int) $sectionId,
    ));
    $row = $stmt->fetch();
    if (!$row || !password_verify($curr, $row['password_hash'])) {
        return array('ok' => false, 'status' => 400, 'message' => 'كلمة المرور الحالية غير صحيحة.');
    }

    $upd = $pdo->prepare(
        'UPDATE accounts SET password_hash = :hash WHERE id = :id AND section_id = :section_id'
    );
    $upd->execute(array(
        ':hash' => password_hash($next, PASSWORD_DEFAULT),
        ':id' => (int) $accountId,
        ':section_id' => (int) $sectionId,
    ));

    return array('ok' => true, 'status' => 200, 'message' => 'تم تغيير كلمة المرور بنجاح.');
}

function jg_handle_auth_login()
{
    $body = jg_read_json();
    $res = jg_auth_login_logic(
        jg_db(),
        isset($body['username']) ? $body['username'] : '',
        isset($body['password']) ? $body['password'] : ''
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_auth_logout()
{
    jg_require_auth_section_id();
    jg_require_csrf();
    jg_destroy_session();
    jg_json_response(array('ok' => true, 'message' => 'تم تسجيل الخروج بنجاح.'), 200);
}

function jg_handle_auth_me()
{
    $sectionId = jg_require_auth_section_id();
    $accountId = (int) $_SESSION['account_id'];
    $info = jg_auth_fetch_account_info(jg_db(), $accountId, $sectionId);
    if (!$info) {
        jg_destroy_session();
        jg_error_response('الجلسة غير صالحة.', 401);
    }
    jg_json_response(array(
        'ok' => true,
        'csrfToken' => jg_get_csrf_token(),
        'account' => $info['account'],
        'section' => $info['section'],
    ), 200);
}

function jg_handle_auth_change_password()
{
    $sectionId = jg_require_auth_section_id();
    jg_require_csrf();
    $body = jg_read_json();
    $res = jg_auth_change_password_logic(
        jg_db(),
        (int) $_SESSION['account_id'],
        $sectionId,
        isset($body['currentPassword']) ? $body['currentPassword'] : '',
        isset($body['newPassword']) ? $body['newPassword'] : ''
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
