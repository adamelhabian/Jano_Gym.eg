<?php
/**
 * Jano Gym — Quick Services Route Handlers (PHP 7.4+ compatible)
 */

function jg_qs_meta($serviceKey)
{
    $map = array(
        'single_session' => array('key' => 'single_session', 'label' => 'حصة منفردة'),
        'sauna_steam' => array('key' => 'sauna_steam', 'label' => 'ساونا وبخار'),
        'jacuzzi' => array('key' => 'jacuzzi', 'label' => 'جاكوزي'),
    );
    return isset($map[$serviceKey]) ? $map[$serviceKey] : null;
}

function jg_qs_list_logic(PDO $pdo, $sectionId, $date = '')
{
    $sec = (int) $sectionId;
    $d = trim((string) $date);
    if ($d !== '') {
        $stmt = $pdo->prepare(
            'SELECT * FROM service_sales WHERE section_id = :section_id AND sold_at = :sold_at ORDER BY id DESC'
        );
        $stmt->execute(array(':section_id' => $sec, ':sold_at' => $d));
    } else {
        $stmt = $pdo->prepare(
            'SELECT * FROM service_sales WHERE section_id = :section_id ORDER BY sold_at DESC, id DESC'
        );
        $stmt->execute(array(':section_id' => $sec));
    }
    return array('ok' => true, 'status' => 200, 'sales' => $stmt->fetchAll());
}

function jg_qs_record_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $meta = jg_qs_meta(isset($data['serviceKey']) ? (string) $data['serviceKey'] : '');
    if (!$meta) {
        return array('ok' => false, 'status' => 400, 'message' => 'نوع الخدمة غير صحيح.');
    }

    $name = isset($data['traineeName']) ? trim((string) $data['traineeName']) : '';
    $amount = isset($data['amount']) ? round((float) $data['amount'], 2) : 0.0;
    $date = isset($data['date']) ? trim((string) $data['date']) : '';

    if ($date === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        return array('ok' => false, 'status' => 400, 'message' => 'التاريخ مطلوب بصيغة YYYY-MM-DD.');
    }
    if ($amount <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'أدخل مبلغاً صحيحاً أكبر من صفر.');
    }

    $pdo->beginTransaction();
    try {
        $insSale = $pdo->prepare(
            'INSERT INTO service_sales (section_id, service_key, service_label, trainee_name, amount, sold_at)
             VALUES (:section_id, :service_key, :service_label, :trainee_name, :amount, :sold_at)'
        );
        $insSale->execute(array(
            ':section_id' => $sec,
            ':service_key' => $meta['key'],
            ':service_label' => $meta['label'],
            ':trainee_name' => $name,
            ':amount' => $amount,
            ':sold_at' => $date,
        ));
        $saleId = (int) $pdo->lastInsertId();

        $desc = 'خدمة سريعة: ' . $meta['label'] . ($name !== '' ? ' — ' . $name : '');
        $insPay = $pdo->prepare(
            'INSERT INTO payments (section_id, trainee_id, subscription_id, description, amount, source, notes, paid_at)
             VALUES (:section_id, NULL, NULL, :description, :amount, :source, :notes, :paid_at)'
        );
        $insPay->execute(array(
            ':section_id' => $sec,
            ':description' => $desc,
            ':amount' => $amount,
            ':source' => 'quick_service',
            ':notes' => '',
            ':paid_at' => $date,
        ));
        $paymentId = (int) $pdo->lastInsertId();

        $pdo->commit();
        return array(
            'ok' => true,
            'status' => 201,
            'sale' => array(
                'id' => $saleId,
                'serviceKey' => $meta['key'],
                'serviceLabel' => $meta['label'],
                'traineeName' => $name,
                'amount' => $amount,
                'soldAt' => $date,
            ),
            'paymentId' => $paymentId,
        );
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_handle_qs_list()
{
    $sec = jg_require_auth_section_id();
    $res = jg_qs_list_logic(jg_db(), $sec, isset($_GET['date']) ? $_GET['date'] : '');
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_qs_create()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_qs_record_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
