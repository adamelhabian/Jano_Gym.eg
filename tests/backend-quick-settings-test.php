<?php
/**
 * Jano Gym — Backend Quick Services & Settings Phase 7 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'quick-services.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'settings.php';

$passed = 0;
$failed = 0;

function assert_true($name, $cond)
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
        echo "PASS — {$name}\n";
    } else {
        $failed++;
        echo "FAIL — {$name}\n";
    }
}

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_qs_st_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();

// 1. All 3 quick service types + optional trainee name for single_session
$q1 = jg_qs_record_logic($pdo, $menSecId, array('serviceKey' => 'single_session', 'traineeName' => '', 'amount' => 50, 'date' => '2026-12-29'));
$q2 = jg_qs_record_logic($pdo, $menSecId, array('serviceKey' => 'sauna_steam', 'traineeName' => '', 'amount' => 150, 'date' => '2026-12-29'));
$q3 = jg_qs_record_logic($pdo, $menSecId, array('serviceKey' => 'jacuzzi', 'traineeName' => 'كريم', 'amount' => 150, 'date' => '2026-12-28'));

$payCount = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId} AND source='quick_service'")->fetchColumn();
$subCount = (int) $pdo->query("SELECT COUNT(*) FROM subscriptions WHERE section_id={$menSecId}")->fetchColumn();
$attCount = (int) $pdo->query("SELECT COUNT(*) FROM attendance WHERE section_id={$menSecId}")->fetchColumn();

assert_true('All 3 quick services succeed (including single_session with empty name)', $q1['ok'] && $q2['ok'] && $q3['ok']);
assert_true('Quick services record income once each and create no subscription/attendance', $payCount === 3 && $subCount === 0 && $attCount === 0);

// 2. Date filtering & validation
$filtered = jg_qs_list_logic($pdo, $menSecId, '2026-12-29');
assert_true('Quick service date filter returns matching sales only', count($filtered['sales']) === 2);

assert_true('Quick service rejects invalid amount and date',
    !jg_qs_record_logic($pdo, $menSecId, array('serviceKey' => 'single_session', 'amount' => 0, 'date' => '2026-12-29'))['ok'] &&
    !jg_qs_record_logic($pdo, $menSecId, array('serviceKey' => 'single_session', 'amount' => 50, 'date' => ''))['ok']
);

// 3. Independent Men/Women settings & historical sale preservation
$updMen = jg_settings_update_logic($pdo, $menSecId, array('plan_day_by_day_price' => 400, 'single_session_price' => 75));
$menSet = jg_settings_get_logic($pdo, $menSecId)['settings'];
$womenSet = jg_settings_get_logic($pdo, $womenSecId)['settings'];
$oldSaleAmt = (float) $pdo->query("SELECT amount FROM service_sales WHERE id={$q1['sale']['id']}")->fetchColumn();

assert_true('Updating Men settings does not affect Women settings or old sale',
    $updMen['ok'] && $menSet['plan_day_by_day_price'] === 400.0 && $menSet['single_session_price'] === 75.0 &&
    $womenSet['plan_day_by_day_price'] === 300.0 && $womenSet['single_session_price'] === 50.0 &&
    $oldSaleAmt === 50.0
);

// 4. Reject unknown setting key & negative value
assert_true('Settings reject unknown keys and negative values',
    !jg_settings_update_logic($pdo, $menSecId, array('evil_key' => 100))['ok'] &&
    !jg_settings_update_logic($pdo, $menSecId, array('jacuzzi_price' => -5))['ok']
);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
