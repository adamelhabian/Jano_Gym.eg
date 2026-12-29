<?php
/**
 * Jano Gym — Attendance Route Handlers (PHP 7.4+ compatible)
 */

function jg_att_subscription_status($sub, $refDate = null)
{
    $today = $refDate !== null ? $refDate : date('Y-m-d');
    $remaining = (int) $sub['total_sessions'] - (int) $sub['used_sessions'];
    $isExpired = ($sub['end_date'] < $today);

    if ($isExpired && $remaining <= 0) {
        return 'expired_empty';
    }
    if ($isExpired && $remaining > 0) {
        return 'expired_sessions';
    }
    if (!$isExpired && $remaining <= 0) {
        return 'active_empty';
    }
    return 'active';
}

function jg_att_get_trainee_detail(PDO $pdo, $sectionId, $traineeId, $refDate = null)
{
    $sec = (int) $sectionId;
    $tid = (int) $traineeId;

    $tStmt = $pdo->prepare('SELECT id, full_name, phone, notes, created_at FROM trainees WHERE id = :id AND section_id = :section_id LIMIT 1');
    $tStmt->execute(array(':id' => $tid, ':section_id' => $sec));
    $trainee = $tStmt->fetch();
    if (!$trainee) {
        return null;
    }

    $subStmt = $pdo->prepare('SELECT * FROM subscriptions WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY id DESC LIMIT 1');
    $subStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $sub = $subStmt->fetch() ?: null;

    $debtStmt = $pdo->prepare('SELECT COALESCE(SUM(remaining_debt), 0) FROM subscriptions WHERE section_id = :section_id AND trainee_id = :trainee_id');
    $debtStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $totalDebt = round((float) $debtStmt->fetchColumn(), 2);

    $lastStmt = $pdo->prepare('SELECT attended_at FROM attendance WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY attended_at DESC LIMIT 1');
    $lastStmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    $lastAtt = $lastStmt->fetchColumn();

    $status = $sub ? jg_att_subscription_status($sub, $refDate) : 'expired_empty';
    $remaining = $sub ? max(0, (int) $sub['total_sessions'] - (int) $sub['used_sessions']) : 0;

    return array(
        'trainee' => array(
            'id' => (int) $trainee['id'],
            'fullName' => $trainee['full_name'],
            'phone' => $trainee['phone'],
            'notes' => $trainee['notes'],
            'createdAt' => $trainee['created_at'],
        ),
        'subscription' => $sub,
        'status' => $status,
        'remainingSessions' => $remaining,
        'totalDebt' => $totalDebt,
        'lastAttendance' => $lastAtt !== false ? $lastAtt : null,
    );
}

function jg_att_list_logic(PDO $pdo, $sectionId, $traineeId = 0, $date = '')
{
    $sec = (int) $sectionId;
    $sql = 'SELECT a.*, t.full_name FROM attendance a INNER JOIN trainees t ON t.id = a.trainee_id WHERE a.section_id = :section_id';
    $params = array(':section_id' => $sec);

    if ((int) $traineeId > 0) {
        $sql .= ' AND a.trainee_id = :trainee_id';
        $params[':trainee_id'] = (int) $traineeId;
    }
    if (trim((string) $date) !== '') {
        $sql .= ' AND a.attended_at LIKE :date_prefix';
        $params[':date_prefix'] = trim((string) $date) . '%';
    }
    $sql .= ' ORDER BY a.attended_at DESC, a.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return array('ok' => true, 'status' => 200, 'attendance' => $stmt->fetchAll());
}

function jg_att_search_logic(PDO $pdo, $sectionId, $query)
{
    $sec = (int) $sectionId;
    $q = trim((string) $query);
    if ($q === '') {
        return array('ok' => true, 'status' => 200, 'matches' => array());
    }

    $stmt = $pdo->prepare('SELECT id FROM trainees WHERE section_id = :section_id AND full_name LIKE :q ORDER BY full_name ASC');
    $stmt->execute(array(':section_id' => $sec, ':q' => '%' . $q . '%'));
    $ids = $stmt->fetchAll(PDO::FETCH_COLUMN);

    $matches = array();
    foreach ($ids as $tid) {
        $detail = jg_att_get_trainee_detail($pdo, $sec, (int) $tid);
        if ($detail !== null) {
            $matches[] = $detail;
        }
    }
    return array('ok' => true, 'status' => 200, 'matches' => $matches);
}

function jg_att_checkin_logic(PDO $pdo, $sectionId, $traineeId, $isCaptainOverride = false, $refDate = null)
{
    $sec = (int) $sectionId;
    $tid = (int) $traineeId;
    if ($tid <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'معرف المتدرب غير صحيح.');
    }

    $detail = jg_att_get_trainee_detail($pdo, $sec, $tid, $refDate);
    if (!$detail) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }
    if (!$detail['subscription']) {
        return array('ok' => false, 'status' => 400, 'message' => 'لا يوجد اشتراك لهذا المتدرب.');
    }

    $status = $detail['status'];
    if ($status === 'active_empty' || $status === 'expired_empty') {
        return array('ok' => false, 'status' => 400, 'message' => 'تم استهلاك جميع حصص الاشتراك — يلزم تجديد الاشتراك.');
    }
    if ($status === 'expired_sessions' && !$isCaptainOverride) {
        return array('ok' => false, 'status' => 400, 'message' => 'الاشتراك منتهي — يلزم موافقة الكابتن أو تجديد الاشتراك.');
    }

    $subId = (int) $detail['subscription']['id'];
    $attType = ($status === 'expired_sessions' && $isCaptainOverride) ? 'captain_override' : 'normal';
    $attendedAt = ($refDate !== null ? $refDate : date('Y-m-d')) . ' ' . date('H:i');

    $pdo->beginTransaction();
    try {
        // Deduct exactly 1 session atomically; preserve end_date untouched
        $upd = $pdo->prepare(
            'UPDATE subscriptions
             SET used_sessions = used_sessions + 1
             WHERE id = :id AND section_id = :section_id AND used_sessions < total_sessions'
        );
        $upd->execute(array(':id' => $subId, ':section_id' => $sec));
        if ($upd->rowCount() !== 1) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 400, 'message' => 'تم استهلاك جميع حصص الاشتراك.');
        }

        $ins = $pdo->prepare(
            'INSERT INTO attendance (section_id, trainee_id, subscription_id, attendance_type, attended_at)
             VALUES (:section_id, :trainee_id, :subscription_id, :attendance_type, :attended_at)'
        );
        $ins->execute(array(
            ':section_id' => $sec,
            ':trainee_id' => $tid,
            ':subscription_id' => $subId,
            ':attendance_type' => $attType,
            ':attended_at' => $attendedAt,
        ));
        $attId = (int) $pdo->lastInsertId();

        $pdo->commit();
        return array(
            'ok' => true,
            'status' => 201,
            'attendance' => array(
                'id' => $attId,
                'traineeId' => $tid,
                'subscriptionId' => $subId,
                'type' => $attType,
                'attendedAt' => $attendedAt,
            ),
            'remainingAfter' => $detail['remainingSessions'] - 1,
        );
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_handle_att_list()
{
    $sec = jg_require_auth_section_id();
    $res = jg_att_list_logic(
        jg_db(),
        $sec,
        isset($_GET['traineeId']) ? (int) $_GET['traineeId'] : 0,
        isset($_GET['date']) ? $_GET['date'] : ''
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_att_search()
{
    $sec = jg_require_auth_section_id();
    $res = jg_att_search_logic(jg_db(), $sec, isset($_GET['q']) ? $_GET['q'] : '');
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_att_status()
{
    $sec = jg_require_auth_section_id();
    $tid = isset($_GET['traineeId']) ? (int) $_GET['traineeId'] : 0;
    $detail = jg_att_get_trainee_detail(jg_db(), $sec, $tid);
    if (!$detail) {
        jg_error_response('المتدرب غير موجود في هذا القسم.', 404);
    }
    jg_json_response(array('ok' => true, 'detail' => $detail), 200);
}

function jg_handle_att_checkin()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $body = jg_read_json();
    $res = jg_att_checkin_logic(
        jg_db(),
        $sec,
        isset($body['traineeId']) ? (int) $body['traineeId'] : 0,
        !empty($body['isCaptainOverride'])
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
