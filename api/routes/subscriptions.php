<?php
/**
 * Jano Gym — Subscriptions Route Handlers (PHP 7.4+ compatible)
 */

function jg_sub_plan_meta($planKey)
{
    $plans = array(
        'day_by_day' => array('key' => 'day_by_day', 'label' => 'يوم ويوم', 'baseSessions' => 12, 'settingKey' => 'plan_day_by_day_price'),
        'daily' => array('key' => 'daily', 'label' => 'كل يوم', 'baseSessions' => 20, 'settingKey' => 'plan_daily_price'),
    );
    return isset($plans[$planKey]) ? $plans[$planKey] : null;
}

function jg_sub_package_meta($packageKey)
{
    $packages = array(
        'full' => array('key' => 'full', 'label' => 'شهر كامل', 'factor' => 1.0, 'days' => 30),
        'three_quarter' => array('key' => 'three_quarter', 'label' => 'ثلاثة أرباع شهر', 'factor' => 0.75, 'days' => 21),
        'half' => array('key' => 'half', 'label' => 'نصف شهر', 'factor' => 0.5, 'days' => 15),
        'quarter' => array('key' => 'quarter', 'label' => 'ربع شهر', 'factor' => 0.25, 'days' => 7),
    );
    return isset($packages[$packageKey]) ? $packages[$packageKey] : null;
}

function jg_sub_add_days($dateStr, $days)
{
    $ts = strtotime($dateStr);
    if ($ts === false) {
        return date('Y-m-d');
    }
    return date('Y-m-d', strtotime('+' . (int) $days . ' days', $ts));
}

function jg_sub_compute_quote(PDO $pdo, $sectionId, $planKey, $packageKey, $startDate = null)
{
    $plan = jg_sub_plan_meta($planKey);
    $pkg = jg_sub_package_meta($packageKey);
    if (!$plan) {
        return array('ok' => false, 'status' => 400, 'message' => 'نوع الاشتراك غير صحيح.');
    }
    if (!$pkg) {
        return array('ok' => false, 'status' => 400, 'message' => 'مدة الاشتراك غير صحيحة.');
    }

    $stmt = $pdo->prepare(
        'SELECT setting_value FROM settings WHERE section_id = :section_id AND setting_key = :key LIMIT 1'
    );
    $stmt->execute(array(':section_id' => (int) $sectionId, ':key' => $plan['settingKey']));
    $rawPrice = $stmt->fetchColumn();
    $basePrice = $rawPrice !== false ? (float) $rawPrice : 0.0;

    $start = ($startDate !== null && trim((string) $startDate) !== '') ? trim((string) $startDate) : date('Y-m-d');
    $end = jg_sub_add_days($start, $pkg['days']);

    return array(
        'ok' => true,
        'status' => 200,
        'quote' => array(
            'planKey' => $plan['key'],
            'planName' => $plan['label'],
            'packageKey' => $pkg['key'],
            'packageName' => $pkg['label'],
            'totalSessions' => (int) round($plan['baseSessions'] * $pkg['factor']),
            'totalPrice' => (float) round($basePrice * $pkg['factor']),
            'days' => (int) $pkg['days'],
            'startDate' => $start,
            'endDate' => $end,
        ),
    );
}

function jg_sub_find_trainee(PDO $pdo, $sectionId, $traineeId)
{
    $stmt = $pdo->prepare(
        'SELECT id, full_name FROM trainees WHERE id = :id AND section_id = :section_id LIMIT 1'
    );
    $stmt->execute(array(':id' => (int) $traineeId, ':section_id' => (int) $sectionId));
    return $stmt->fetch() ?: null;
}

function jg_sub_list_logic(PDO $pdo, $sectionId, $traineeId)
{
    $sec = (int) $sectionId;
    $tid = (int) $traineeId;
    if ($tid <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'معرف المتدرب غير صحيح.');
    }
    if (!jg_sub_find_trainee($pdo, $sec, $tid)) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }
    $stmt = $pdo->prepare(
        'SELECT * FROM subscriptions WHERE section_id = :section_id AND trainee_id = :trainee_id ORDER BY id DESC'
    );
    $stmt->execute(array(':section_id' => $sec, ':trainee_id' => $tid));
    return array('ok' => true, 'status' => 200, 'subscriptions' => $stmt->fetchAll());
}

function jg_sub_get_logic(PDO $pdo, $sectionId, $subId)
{
    $stmt = $pdo->prepare(
        'SELECT * FROM subscriptions WHERE id = :id AND section_id = :section_id LIMIT 1'
    );
    $stmt->execute(array(':id' => (int) $subId, ':section_id' => (int) $sectionId));
    $sub = $stmt->fetch();
    if (!$sub) {
        return array('ok' => false, 'status' => 404, 'message' => 'الاشتراك غير موجود في هذا القسم.');
    }
    return array('ok' => true, 'status' => 200, 'subscription' => $sub);
}

function jg_sub_create_logic(PDO $pdo, $sectionId, $data, $isRenewal = false)
{
    $sec = (int) $sectionId;
    $tid = isset($data['traineeId']) ? (int) $data['traineeId'] : 0;
    $trainee = jg_sub_find_trainee($pdo, $sec, $tid);
    if (!$trainee) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }

    $planKey = isset($data['planKey']) ? (string) $data['planKey'] : '';
    $packageKey = isset($data['packageKey']) ? (string) $data['packageKey'] : '';
    $startDate = isset($data['startDate']) && trim((string) $data['startDate']) !== '' ? trim((string) $data['startDate']) : date('Y-m-d');

    $quoteRes = jg_sub_compute_quote($pdo, $sec, $planKey, $packageKey, $startDate);
    if (!$quoteRes['ok']) {
        return $quoteRes;
    }
    $q = $quoteRes['quote'];

    $endDate = isset($data['endDate']) && trim((string) $data['endDate']) !== '' ? trim((string) $data['endDate']) : $q['endDate'];
    $totalPrice = array_key_exists('totalPrice', $data) && $data['totalPrice'] !== '' ? (float) $data['totalPrice'] : $q['totalPrice'];
    $paidAmount = isset($data['paidAmount']) && $data['paidAmount'] !== '' ? (float) $data['paidAmount'] : 0.0;

    if ($totalPrice < 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'سعر الاشتراك غير صحيح.');
    }
    if ($paidAmount < 0 || $paidAmount > $totalPrice) {
        return array('ok' => false, 'status' => 400, 'message' => 'المبلغ المدفوع يجب أن يكون بين 0 وسعر الاشتراك.');
    }

    $remainingDebt = round($totalPrice - $paidAmount, 2);

    $pdo->beginTransaction();
    try {
        $ins = $pdo->prepare(
            'INSERT INTO subscriptions
             (section_id, trainee_id, plan_key, plan_name, package_key, package_name,
              total_sessions, used_sessions, total_price, paid_amount, remaining_debt, cancelled_debt,
              start_date, end_date, is_migrated)
             VALUES
             (:section_id, :trainee_id, :plan_key, :plan_name, :package_key, :package_name,
              :total_sessions, 0, :total_price, :paid_amount, :remaining_debt, 0,
              :start_date, :end_date, 0)'
        );
        $ins->execute(array(
            ':section_id' => $sec,
            ':trainee_id' => $tid,
            ':plan_key' => $q['planKey'],
            ':plan_name' => $q['planName'],
            ':package_key' => $q['packageKey'],
            ':package_name' => $q['packageName'],
            ':total_sessions' => $q['totalSessions'],
            ':total_price' => $totalPrice,
            ':paid_amount' => $paidAmount,
            ':remaining_debt' => $remainingDebt,
            ':start_date' => $startDate,
            ':end_date' => $endDate,
        ));
        $subId = (int) $pdo->lastInsertId();

        // Record income ONLY for money actually received
        if ($paidAmount > 0) {
            $descPrefix = $isRenewal ? 'تجديد اشتراك ' : 'اشتراك ';
            $pay = $pdo->prepare(
                'INSERT INTO payments (section_id, trainee_id, subscription_id, description, amount, source, notes, paid_at)
                 VALUES (:section_id, :trainee_id, :subscription_id, :description, :amount, :source, :notes, :paid_at)'
            );
            $pay->execute(array(
                ':section_id' => $sec,
                ':trainee_id' => $tid,
                ':subscription_id' => $subId,
                ':description' => $descPrefix . $q['planName'] . ' — ' . $trainee['full_name'],
                ':amount' => $paidAmount,
                ':source' => 'subscription',
                ':notes' => '',
                ':paid_at' => date('Y-m-d'),
            ));
        }

        $pdo->commit();
        return jg_sub_get_logic($pdo, $sec, $subId);
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_sub_migrate_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $tid = isset($data['traineeId']) ? (int) $data['traineeId'] : 0;
    if (!jg_sub_find_trainee($pdo, $sec, $tid)) {
        return array('ok' => false, 'status' => 404, 'message' => 'المتدرب غير موجود في هذا القسم.');
    }

    $plan = jg_sub_plan_meta(isset($data['planKey']) ? (string) $data['planKey'] : '');
    $pkg = jg_sub_package_meta(isset($data['packageKey']) ? (string) $data['packageKey'] : '');
    if (!$plan || !$pkg) {
        return array('ok' => false, 'status' => 400, 'message' => 'بيانات نوع أو مدة الاشتراك غير صحيحة.');
    }

    $totalSessions = isset($data['totalSessions']) ? (int) $data['totalSessions'] : 0;
    $usedSessions = isset($data['usedSessions']) ? (int) $data['usedSessions'] : 0;
    if ($totalSessions <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'إجمالي الحصص يجب أن يكون أكبر من صفر.');
    }
    if ($usedSessions < 0 || $usedSessions > $totalSessions) {
        return array('ok' => false, 'status' => 400, 'message' => 'الحصص المحضورة غير صحيحة.');
    }

    $startDate = isset($data['startDate']) && trim((string) $data['startDate']) !== '' ? trim((string) $data['startDate']) : date('Y-m-d');
    $endDate = isset($data['endDate']) && trim((string) $data['endDate']) !== '' ? trim((string) $data['endDate']) : jg_sub_add_days($startDate, $pkg['days']);

    $pdo->beginTransaction();
    try {
        $ins = $pdo->prepare(
            'INSERT INTO subscriptions
             (section_id, trainee_id, plan_key, plan_name, package_key, package_name,
              total_sessions, used_sessions, total_price, paid_amount, remaining_debt, cancelled_debt,
              start_date, end_date, is_migrated)
             VALUES
             (:section_id, :trainee_id, :plan_key, :plan_name, :package_key, :package_name,
              :total_sessions, :used_sessions, 0, 0, 0, 0,
              :start_date, :end_date, 1)'
        );
        $ins->execute(array(
            ':section_id' => $sec,
            ':trainee_id' => $tid,
            ':plan_key' => $plan['key'],
            ':plan_name' => $plan['label'],
            ':package_key' => $pkg['key'],
            ':package_name' => $pkg['label'],
            ':total_sessions' => $totalSessions,
            ':used_sessions' => $usedSessions,
            ':start_date' => $startDate,
            ':end_date' => $endDate,
        ));
        $subId = (int) $pdo->lastInsertId();
        $pdo->commit();
        return jg_sub_get_logic($pdo, $sec, $subId);
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_handle_sub_list()
{
    $sec = jg_require_auth_section_id();
    $res = jg_sub_list_logic(jg_db(), $sec, isset($_GET['traineeId']) ? (int) $_GET['traineeId'] : 0);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_sub_get()
{
    $sec = jg_require_auth_section_id();
    $res = jg_sub_get_logic(jg_db(), $sec, isset($_GET['id']) ? (int) $_GET['id'] : 0);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_sub_quote()
{
    $sec = jg_require_auth_section_id();
    $res = jg_sub_compute_quote(
        jg_db(),
        $sec,
        isset($_GET['planKey']) ? $_GET['planKey'] : '',
        isset($_GET['packageKey']) ? $_GET['packageKey'] : '',
        isset($_GET['startDate']) ? $_GET['startDate'] : null
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_sub_create()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_sub_create_logic(jg_db(), $sec, jg_read_json(), false);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_sub_renew()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_sub_create_logic(jg_db(), $sec, jg_read_json(), true);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_sub_migrate()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_sub_migrate_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
