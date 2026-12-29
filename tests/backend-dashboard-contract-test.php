<?php
/**
 * Jano Gym — Backend Phase 9 Dashboard & Trainees Contract Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'subscriptions.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'attendance.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'settings.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'dashboard.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_dash_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();
$today = '2026-12-29';

$t1 = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'أحمد علي'))['trainee']['id'];
$tW = jg_trainees_create_logic($pdo, $womenSecId, array('fullName' => 'سارة حسن'))['trainee']['id'];

jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $t1, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-12-01', 'endDate' => $today, 'paidAmount' => 100));
jg_sub_create_logic($pdo, $womenSecId, array('traineeId' => $tW, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'startDate' => '2026-12-01', 'endDate' => '2026-12-31', 'paidAmount' => 300));

// Record 6 attendances for Men to verify recentAttendance LIMIT 5
for ($i = 0; $i < 6; $i++) {
    jg_att_checkin_logic($pdo, $menSecId, $t1, false, $today);
}

// 1. Dashboard summary correctness & isolation
$dash = jg_dashboard_summary_logic($pdo, $menSecId, $today);
assert_true('Dashboard returns correct Men metrics and excludes Women',
    $dash['today'] === $today &&
    $dash['todayAttendance'] === 6 &&
    $dash['activeTrainees'] === 1 &&
    $dash['expiringToday'] === 1 &&
    isset($dash['settings']['plan_day_by_day_price'])
);
assert_true('Dashboard recentAttendance capped at 5 records with camelCase fields',
    count($dash['recentAttendance']) === 5 &&
    isset($dash['recentAttendance'][0]['traineeId']) &&
    isset($dash['recentAttendance'][0]['attendedAt'])
);

// 2. Trainees list contract (single-query summary with camelCase)
$list = jg_trainees_list_logic($pdo, $menSecId, '', $today);
$row = $list['trainees'][0];
assert_true('Trainees list includes camelCase subscription summary, sessions, lastAttendance, and status',
    count($list['trainees']) === 1 &&
    $row['trainee']['fullName'] === 'أحمد علي' &&
    $row['subscription']['planName'] === 'يوم ويوم' &&
    $row['subscription']['endDate'] === $today &&
    $row['subscription']['totalSessions'] === 12 &&
    $row['usedSessions'] === 6 &&
    $row['remainingSessions'] === 6 &&
    (float) $row['totalDebt'] === 200.0 &&
    $row['status'] === 'active' &&
    strpos($row['lastAttendance'], $today) === 0
);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
