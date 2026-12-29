<?php
/**
 * Jano Gym — Backend Attendance Phase 5 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'subscriptions.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'attendance.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_att_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();
$today = '2026-12-29';

// Create trainees for all 4 states + 1 women trainee
$t1 = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'نشط مع حصص'))['trainee']['id'];
$t2 = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'نشط بدون حصص'))['trainee']['id'];
$t3 = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'منتهي مع حصص'))['trainee']['id'];
$t4 = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'منتهي بدون حصص'))['trainee']['id'];
$tW = jg_trainees_create_logic($pdo, $womenSecId, array('fullName' => 'متدربة حريمي'))['trainee']['id'];

// t1: active with remaining_debt (debt must NOT block attendance)
jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $t1, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-12-01', 'endDate' => '2026-12-31', 'paidAmount' => 0));
// t2: active_empty
$s2 = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $t2, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-12-01', 'endDate' => '2026-12-31', 'paidAmount' => 300))['subscription']['id'];
$pdo->exec("UPDATE subscriptions SET used_sessions = 12 WHERE id = {$s2}");
// t3: expired_sessions
$s3 = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $t3, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-11-01', 'endDate' => '2026-12-01', 'paidAmount' => 300))['subscription']['id'];
$pdo->exec("UPDATE subscriptions SET used_sessions = 8 WHERE id = {$s3}");
// t4: expired_empty
$s4 = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $t4, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-11-01', 'endDate' => '2026-12-01', 'paidAmount' => 300))['subscription']['id'];
$pdo->exec("UPDATE subscriptions SET used_sessions = 12 WHERE id = {$s4}");
// tW: women active
jg_sub_create_logic($pdo, $womenSecId, array('traineeId' => $tW, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-12-01', 'endDate' => '2026-12-31', 'paidAmount' => 300));

// 1. State 1: active with debt -> normal check-in allowed, debt doesn't block, no payment created
$payBefore = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
$d1 = jg_att_get_trainee_detail($pdo, $menSecId, $t1, $today);
$c1 = jg_att_checkin_logic($pdo, $menSecId, $t1, false, $today);
$payAfter = (int) $pdo->query("SELECT COUNT(*) FROM payments WHERE section_id={$menSecId}")->fetchColumn();
assert_true('State 1 (active with debt) allows check-in, deducts 1 session, creates no payment', $d1['status'] === 'active' && $c1['ok'] && $c1['remainingAfter'] === 11 && $payAfter === $payBefore);

// 2. State 2: active_empty -> blocks both normal and captain override
$d2 = jg_att_get_trainee_detail($pdo, $menSecId, $t2, $today);
$c2n = jg_att_checkin_logic($pdo, $menSecId, $t2, false, $today);
$c2o = jg_att_checkin_logic($pdo, $menSecId, $t2, true, $today);
assert_true('State 2 (active_empty) blocks normal and captain override check-in', $d2['status'] === 'active_empty' && !$c2n['ok'] && !$c2o['ok']);

// 3. State 3: expired_sessions -> blocks normal, allows captain override, preserves end_date
$d3 = jg_att_get_trainee_detail($pdo, $menSecId, $t3, $today);
$c3n = jg_att_checkin_logic($pdo, $menSecId, $t3, false, $today);
$c3o = jg_att_checkin_logic($pdo, $menSecId, $t3, true, $today);
$s3After = jg_sub_get_logic($pdo, $menSecId, $s3)['subscription'];
assert_true('State 3 (expired_sessions) blocks normal, allows captain_override, preserves end_date', $d3['status'] === 'expired_sessions' && !$c3n['ok'] && $c3o['ok'] && $c3o['attendance']['type'] === 'captain_override' && $s3After['end_date'] === '2026-12-01' && (int)$s3After['used_sessions'] === 9);

// 4. State 4: expired_empty -> blocks both normal and captain override
$d4 = jg_att_get_trainee_detail($pdo, $menSecId, $t4, $today);
$c4n = jg_att_checkin_logic($pdo, $menSecId, $t4, false, $today);
$c4o = jg_att_checkin_logic($pdo, $menSecId, $t4, true, $today);
assert_true('State 4 (expired_empty) blocks normal and captain override check-in', $d4['status'] === 'expired_empty' && !$c4n['ok'] && !$c4o['ok']);

// 5. Cross-section isolation
$crossCheck = jg_att_checkin_logic($pdo, $menSecId, $tW, false, $today);
assert_true('Men cannot record attendance for Women trainee', !$crossCheck['ok'] && $crossCheck['status'] === 404);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
