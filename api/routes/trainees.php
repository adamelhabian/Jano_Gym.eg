<?php
/**
 * Jano Gym — Trainees Route Handlers (PHP 7.4+ compatible)
 */

function jg_trainees_list_logic(PDO $pdo, $sectionId, $searchQuery = '')
{
    $sec = (int) $sectionId;
    $q = trim((string) $searchQuery);

    if ($q !== '') {
        $stmt = $pdo->prepare(
            'SELECT id, section_id, full_name, phone, notes, created_at
             FROM trainees
             WHERE section_id = :section_id AND full_name LIKE :q
             ORDER BY id DESC'
        );
        $stmt->execute(array(
            ':section_id' => $sec,
            ':q' => '%' . $q . '%',
        ));
    } else {
        $stmt = $pdo->prepare(
            'SELECT id, section_id, full_name, phone, notes, created_at
             FROM trainees
             WHERE section_id = :section_id
             ORDER BY id DESC'
        );
        $stmt->execute(array(':section_id' => $sec));
    }

    $rows = $stmt->fetchAll();
    $out = array();
    foreach ($rows as $row) {
        $tid = (int) $row['id'];

        $debtStmt = $pdo->prepare(
            'SELECT COALESCE(SUM(remaining_debt), 0) FROM subscriptions WHERE section_id = :section_id AND trainee_id = :trainee_id'
        );
        $debtStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
        $totalDebt = round((float) $debtStmt->fetchColumn(), 2);

        $out[] = array(
            'id' => $tid,
            'fullName' => $row['full_name'],
            'phone' => $row['phone'],
            'notes' => $row['notes'],
            'createdAt' => $row['created_at'],
            'totalDebt' => $totalDebt,
        );
    }

    return array('ok' => true, 'status' => 200, 'trainees' => $out);
}

function jg_trainees_get_logic(PDO $pdo, $sectionId, $traineeId)
{
    $sec = (int) $sectionId;
    $tid = (int) $traineeId;
    if ($tid <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'معرف المتدرب غير صحيح.');
    }

    $stmt = $pdo->prepare(
        'SELECT id, section_id, full_name, phone, notes, created_at
         FROM trainees
         WHERE id = :id AND section_id = :section_id
         LIMIT 1'
    );
    $stmt->execute(array(':id' => $tid, ':section_id' => $sec));
    $tr = $stmt->fetch();
    if (!$tr) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }

    $subStmt = $pdo->prepare(
        'SELECT * FROM subscriptions WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY id DESC'
    );
    $subStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $subs = $subStmt->fetchAll();

    $attStmt = $pdo->prepare(
        'SELECT * FROM attendance WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY attended_at DESC'
    );
    $attStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $att = $attStmt->fetchAll();

    $payStmt = $pdo->prepare(
        'SELECT * FROM payments WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY id DESC'
    );
    $payStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $pays = $payStmt->fetchAll();

    $totalDebt = 0.0;
    foreach ($subs as $s) {
        $totalDebt += (float) $s['remaining_debt'];
    }

    return array(
        'ok' => true,
        'status' => 200,
        'trainee' => array(
            'id' => (int) $tr['id'],
            'fullName' => $tr['full_name'],
            'phone' => $tr['phone'],
            'notes' => $tr['notes'],
            'createdAt' => $tr['created_at'],
        ),
        'currentSub' => count($subs) > 0 ? $subs[0] : null,
        'subscriptions' => $subs,
        'attendance' => $att,
        'payments' => $pays,
        'totalDebt' => round($totalDebt, 2),
    );
}

function jg_trainees_create_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $name = isset($data['fullName']) ? trim((string) $data['fullName']) : '';
    $phone = isset($data['phone']) ? trim((string) $data['phone']) : '';
    $notes = isset($data['notes']) ? trim((string) $data['notes']) : '';

    $err = jg_validate_required($name, 'اسم المتدرب');
    if ($err !== null) {
        return array('ok' => false, 'status' => 400, 'message' => $err);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO trainees (section_id, full_name, phone, notes)
         VALUES (:section_id, :full_name, :phone, :notes)'
    );
    $stmt->execute(array(
        ':section_id' => $sec,
        ':full_name' => $name,
        ':phone' => $phone,
        ':notes' => $notes,
    ));

    $id = (int) $pdo->lastInsertId();
    return array(
        'ok' => true,
        'status' => 201,
        'trainee' => array(
            'id' => $id,
            'fullName' => $name,
            'phone' => $phone,
            'notes' => $notes,
        ),
    );
}

function jg_trainees_update_logic(PDO $pdo, $sectionId, $traineeId, $data)
{
    $sec = (int) $sectionId;
    $tid = (int) $traineeId;
    if ($tid <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'معرف المتدرب غير صحيح.');
    }

    $name = isset($data['fullName']) ? trim((string) $data['fullName']) : '';
    $err = jg_validate_required($name, 'اسم المتدرب');
    if ($err !== null) {
        return array('ok' => false, 'status' => 400, 'message' => $err);
    }

    $chk = $pdo->prepare('SELECT id, phone, notes FROM trainees WHERE id = :id AND section_id = :section_id LIMIT 1');
    $chk->execute(array(':id' => $tid, ':section_id' => $sec));
    $existing = $chk->fetch();
    if (!$existing) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }

    $phone = array_key_exists('phone', $data) ? trim((string) $data['phone']) : $existing['phone'];
    $notes = array_key_exists('notes', $data) ? trim((string) $data['notes']) : $existing['notes'];

    $upd = $pdo->prepare(
        'UPDATE trainees SET full_name = :full_name, phone = :phone, notes = :notes
         WHERE id = :id AND section_id = :section_id'
    );
    $upd->execute(array(
        ':full_name' => $name,
        ':phone' => $phone,
        ':notes' => $notes,
        ':id' => $tid,
        ':section_id' => $sec,
    ));

    return array(
        'ok' => true,
        'status' => 200,
        'trainee' => array(
            'id' => $tid,
            'fullName' => $name,
            'phone' => $phone,
            'notes' => $notes,
        ),
    );
}

function jg_handle_trainees_list()
{
    $sectionId = jg_require_auth_section_id();
    $q = isset($_GET['q']) ? $_GET['q'] : '';
    $res = jg_trainees_list_logic(jg_db(), $sectionId, $q);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_trainees_get()
{
    $sectionId = jg_require_auth_section_id();
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    $res = jg_trainees_get_logic(jg_db(), $sectionId, $id);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_trainees_create()
{
    $sectionId = jg_require_auth_section_id();
    jg_require_csrf();
    $body = jg_read_json();
    $res = jg_trainees_create_logic(jg_db(), $sectionId, $body);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_trainees_update()
{
    $sectionId = jg_require_auth_section_id();
    jg_require_csrf();
    $body = jg_read_json();
    $id = isset($body['id']) ? (int) $body['id'] : 0;
    $res = jg_trainees_update_logic(jg_db(), $sectionId, $id, $body);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
