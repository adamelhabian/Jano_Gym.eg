<?php
/**
 * Jano Gym — Trainees Route Handlers (PHP 7.4+ compatible)
 */

function jg_trainees_list_logic(PDO $pdo, $sectionId, $searchQuery = '', $refDate = null)
{
    $sec = (int) $sectionId;
    $q = trim((string) $searchQuery);
    $today = $refDate !== null ? $refDate : date('Y-m-d');

    $sql =
        'SELECT t.id, t.full_name, t.phone, t.notes, t.created_at,
                COALESCE(d.total_debt, 0) AS total_debt,
                la.last_attendance,
                ls.id AS sub_id, ls.plan_key, ls.plan_name, ls.package_key, ls.package_name,
                ls.total_sessions, ls.used_sessions, ls.total_price, ls.paid_amount,
                ls.remaining_debt, ls.cancelled_debt, ls.start_date, ls.end_date, ls.is_migrated
         FROM trainees t
         LEFT JOIN (
             SELECT trainee_id, SUM(remaining_debt) AS total_debt
             FROM subscriptions WHERE section_id = :sec_d GROUP BY trainee_id
         ) d ON d.trainee_id = t.id
         LEFT JOIN (
             SELECT trainee_id, MAX(attended_at) AS last_attendance
             FROM attendance WHERE section_id = :sec_a GROUP BY trainee_id
         ) la ON la.trainee_id = t.id
         LEFT JOIN (
             SELECT s.* FROM subscriptions s
             INNER JOIN (
                 SELECT trainee_id, MAX(id) AS max_id
                 FROM subscriptions WHERE section_id = :sec_s GROUP BY trainee_id
             ) m ON m.max_id = s.id
         ) ls ON ls.trainee_id = t.id
         WHERE t.section_id = :sec_t';

    $params = array(
        ':sec_d' => $sec,
        ':sec_a' => $sec,
        ':sec_s' => $sec,
        ':sec_t' => $sec,
    );

    if ($q !== '') {
        $sql .= ' AND t.full_name LIKE :q';
        $params[':q'] = '%' . $q . '%';
    }
    $sql .= ' ORDER BY t.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $out = array();
    foreach ($stmt->fetchAll() as $row) {
        $sub = null;
        $used = 0;
        $remaining = 0;
        $status = 'expired_empty';

        if ($row['sub_id'] !== null) {
            $used = (int) $row['used_sessions'];
            $total = (int) $row['total_sessions'];
            $remaining = max(0, $total - $used);
            $isExpired = ($row['end_date'] < $today);
            if ($isExpired && $remaining <= 0) {
                $status = 'expired_empty';
            } elseif ($isExpired && $remaining > 0) {
                $status = 'expired_sessions';
            } elseif (!$isExpired && $remaining <= 0) {
                $status = 'active_empty';
            } else {
                $status = 'active';
            }

            $sub = array(
                'id' => (int) $row['sub_id'],
                'planKey' => $row['plan_key'],
                'planName' => $row['plan_name'],
                'packageKey' => $row['package_key'],
                'packageName' => $row['package_name'],
                'totalSessions' => $total,
                'usedSessions' => $used,
                'totalPrice' => (float) $row['total_price'],
                'paidAmount' => (float) $row['paid_amount'],
                'remainingDebt' => (float) $row['remaining_debt'],
                'cancelledDebt' => (float) $row['cancelled_debt'],
                'startDate' => $row['start_date'],
                'endDate' => $row['end_date'],
                'isMigrated' => (bool) $row['is_migrated'],
            );
        }

        $traineeObj = array(
            'id' => (int) $row['id'],
            'fullName' => $row['full_name'],
            'phone' => $row['phone'],
            'notes' => $row['notes'],
            'createdAt' => $row['created_at'],
        );

        $out[] = array(
            'id' => $traineeObj['id'],
            'fullName' => $traineeObj['fullName'],
            'phone' => $traineeObj['phone'],
            'notes' => $traineeObj['notes'],
            'createdAt' => $traineeObj['createdAt'],
            'trainee' => $traineeObj,
            'subscription' => $sub,
            'usedSessions' => $used,
            'remainingSessions' => $remaining,
            'totalDebt' => round((float) $row['total_debt'], 2),
            'lastAttendance' => $row['last_attendance'] !== null ? $row['last_attendance'] : '—',
            'status' => $status,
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
