<?php
/**
 * Jano Gym — Settings Route Handlers (PHP 7.4+ compatible)
 */

function jg_settings_allowed_keys()
{
    return array(
        'plan_day_by_day_price',
        'plan_daily_price',
        'single_session_price',
        'sauna_steam_price',
        'jacuzzi_price',
    );
}

function jg_settings_get_logic(PDO $pdo, $sectionId)
{
    $sec = (int) $sectionId;
    $stmt = $pdo->prepare('SELECT setting_key, setting_value FROM settings WHERE section_id = :section_id');
    $stmt->execute(array(':section_id' => $sec));
    $rows = $stmt->fetchAll();

    $settings = array();
    $allowed = jg_settings_allowed_keys();
    foreach ($allowed as $key) {
        $settings[$key] = 0.0;
    }
    foreach ($rows as $row) {
        if (in_array($row['setting_key'], $allowed, true)) {
            $settings[$row['setting_key']] = (float) $row['setting_value'];
        }
    }
    return array('ok' => true, 'status' => 200, 'settings' => $settings);
}

function jg_settings_update_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $allowed = jg_settings_allowed_keys();
    if (!is_array($data) || count($data) === 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'لا توجد بيانات لتحديثها.');
    }

    $toUpdate = array();
    foreach ($data as $key => $value) {
        if (!in_array($key, $allowed, true)) {
            return array('ok' => false, 'status' => 400, 'message' => 'إعداد غير مسموح بتعديله: ' . $key);
        }
        if ($value === null || !is_numeric($value) || (float) $value < 0) {
            return array('ok' => false, 'status' => 400, 'message' => 'من فضلك تأكد إن كل الأسعار مكتوبة بأرقام صحيحة قبل الحفظ.');
        }
        $toUpdate[$key] = (string) round((float) $value, 2);
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO settings (section_id, setting_key, setting_value)
             VALUES (:section_id, :key, :val)
             ON CONFLICT(section_id, setting_key) DO UPDATE SET setting_value = excluded.setting_value'
        );
        foreach ($toUpdate as $k => $v) {
            $stmt->execute(array(':section_id' => $sec, ':key' => $k, ':val' => $v));
        }
        $pdo->commit();
        return jg_settings_get_logic($pdo, $sec);
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_handle_settings_get()
{
    $sec = jg_require_auth_section_id();
    $res = jg_settings_get_logic(jg_db(), $sec);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_settings_update()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_settings_update_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
