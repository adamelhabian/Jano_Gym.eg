<?php
/**
 * Jano Gym — Backend Subscriptions Phase 4 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'subscriptions.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_sub_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();

$tMen = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'أحمد علي'));
$tWomen = jg_trainees_create_logic($pdo, $womenSecId, array('fullName' => 'سارة حسن'));
$menTid = $tMen['trainee']['id'];
$womenTid = $tWomen['trainee']['id'];

// 1. All 4 packages & both plans
$qFull = jg_sub_compute_quote($pdo, $menSecId, 'day_by_day', 'full', '2026-12-01');
$q75 = jg_sub_compute_quote($pdo, $menSecId, 'daily', 'three_quarter', '2026-12-01');
$q50 = jg_sub_compute_quote($pdo, $menSecId, 'day_by_day', 'half', '2026-12-01');
$q25 = jg_sub_compute_quote($pdo, $menSecId, 'daily', 'quarter', '2026-12-01');

assert_true('Full day_by_day = 12 sessions, 300 EGP, 30 days', $qFull['quote']['totalSessions'] === 12 && (int)$qFull['quote']['totalPrice'] === 300 && $qFull['quote']['endDate'] === '2026-12-31');
assert_true('Three-quarter daily = 15 sessions, 338 EGP, 21 days', $q75['quote']['totalSessions'] === 15 && (int)$q75['quote']['totalPrice'] === 338 && $q75['quote']['endDate'] === '2026-12-22');
assert_true('Half day_by_day = 6 sessions, 150 EGP, 15 days', $q50['quote']['totalSessions'] === 6 && (int)$q50['quote']['totalPrice'] === 150 && $q50['quote']['endDate'] === '2026-12-16');
assert_true('Quarter daily = 5 sessions, 113 EGP, 7 days', $q25['quote']['totalSessions'] === 5 && (int)$q25['quote']['totalPrice'] === 113 && $q25['quote']['endDate'] === '2026-12-08');

// 2. Partial payment records income only for paid amount
$sub1 = jg_sub_create_logic($pdo, $menSecId, array(
    'traineeId' => $menTid,
    'planKey' => 'day_by_day',
    'packageKey' => 'full',
    'startDate' => '2026-12-01',
    'endDate' => '2026-12-30',
    'paidAmount' => 100,
));
$paySum = (float) $pdo->query("SELECT COALESCE(SUM(amount),0) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
assert_true('Partial payment creates subscription with remaining_debt=200 and payment=100', $sub1['ok'] && (float)$sub1['subscription']['remaining_debt'] === 200.0 && $paySum === 100.0);

// 3. Zero payment creates subscription with ZERO payment row
$payCountBefore = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
$subZero = jg_sub_create_logic($pdo, $menSecId, array(
    'traineeId' => $menTid,
    'planKey' => 'daily',
    'packageKey' => 'half',
    'paidAmount' => 0,
));
$payCountAfter = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
assert_true('Zero-payment subscription succeeds with no payment row', $subZero['ok'] && $payCountAfter === $payCountBefore);

// 4. Settings change does NOT alter historical subscription price
$oldPrice = (float) $sub1['subscription']['total_price'];
$pdo->exec("UPDATE settings SET setting_value = '500' WHERE section_id = {$menSecId} AND setting_key = 'plan_day_by_day_price'");
$reRead = jg_sub_get_logic($pdo, $menSecId, $sub1['subscription']['id']);
$newQuote = jg_sub_compute_quote($pdo, $menSecId, 'day_by_day', 'full');
assert_true('Settings update preserves historical price and applies to new quote', (float)$reRead['subscription']['total_price'] === $oldPrice && (float)$newQuote['quote']['totalPrice'] === 500.0);

// 5. Renewal creates independent subscription without attendance or deducting old sessions
$attBefore = (int) $pdo->query("SELECT COUNT(*) FROM attendance WHERE section_id={$menSecId}")->fetchColumn();
$renew = jg_sub_create_logic($pdo, $menSecId, array(
    'traineeId' => $menTid,
    'planKey' => 'day_by_day',
    'packageKey' => 'full',
    'paidAmount' => 500,
), true);
$attAfter = (int) $pdo->query("SELECT COUNT(*) FROM attendance WHERE section_id={$menSecId}")->fetchColumn();
assert_true('Renewal creates new independent subscription with zero attendance', $renew['ok'] && (int)$renew['subscription']['id'] !== (int)$sub1['subscription']['id'] && $attAfter === $attBefore);

// 6. Migrated subscription: is_migrated=1, zero price, zero payment, zero attendance
$payBeforeMig = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
$mig = jg_sub_migrate_logic($pdo, $menSecId, array(
    'traineeId' => $menTid,
    'planKey' => 'day_by_day',
    'packageKey' => 'full',
    'totalSessions' => 12,
    'usedSessions' => 5,
    'startDate' => '2026-12-01',
    'endDate' => '2026-12-31',
));
$payAfterMig = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
assert_true('Migrated subscription sets is_migrated=1 and creates zero payment', $mig['ok'] && (int)$mig['subscription']['is_migrated'] === 1 && (float)$mig['subscription']['total_price'] === 0.0 && $payAfterMig === $payBeforeMig);

// 7. Cross-section isolation
$crossSub = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $womenTid, 'planKey' => 'day_by_day', 'packageKey' => 'full'));
assert_true('Men cannot create subscription for Women trainee', $crossSub['ok'] === false && $crossSub['status'] === 404);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
