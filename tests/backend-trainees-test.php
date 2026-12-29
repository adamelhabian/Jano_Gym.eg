<?php
/**
 * Jano Gym — Backend Trainees Phase 3 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_trainees_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();

// 1. Validation rejects empty name
$badCreate = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => '   '));
assert_true('Create trainee rejects empty fullName', $badCreate['ok'] === false && $badCreate['status'] === 400);

// 2. Create Men and Women trainees
$tMen = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'أحمد محمود', 'phone' => '01011112222'));
$tWomen = jg_trainees_create_logic($pdo, $womenSecId, array('fullName' => 'سارة علي', 'phone' => '01099998888'));
assert_true('Create trainee succeeds for Men and Women sections', $tMen['ok'] === true && $tWomen['ok'] === true);

$menTid = $tMen['trainee']['id'];
$womenTid = $tWomen['trainee']['id'];

// 3. List & search isolation
$menList = jg_trainees_list_logic($pdo, $menSecId, '');
assert_true('Men list returns only Men trainee', count($menList['trainees']) === 1 && $menList['trainees'][0]['id'] === $menTid);

$menSearch = jg_trainees_list_logic($pdo, $menSecId, 'أحمد');
$menSearchEmpty = jg_trainees_list_logic($pdo, $menSecId, 'سارة');
assert_true('Search filters by name within authenticated section only', count($menSearch['trainees']) === 1 && count($menSearchEmpty['trainees']) === 0);

// 4. Cross-section read/update blocked
$crossGet = jg_trainees_get_logic($pdo, $menSecId, $womenTid);
$crossUpd = jg_trainees_update_logic($pdo, $menSecId, $womenTid, array('fullName' => 'تعديل غير مصرح'));
assert_true('Men cannot read or update Women trainee', $crossGet['ok'] === false && $crossGet['status'] === 404 && $crossUpd['ok'] === false && $crossUpd['status'] === 404);

// 5. Valid read and update
$goodGet = jg_trainees_get_logic($pdo, $menSecId, $menTid);
assert_true('Get trainee profile returns trainee details', $goodGet['ok'] === true && $goodGet['trainee']['fullName'] === 'أحمد محمود');

$goodUpd = jg_trainees_update_logic($pdo, $menSecId, $menTid, array('fullName' => 'أحمد محمود حسن'));
$afterUpd = jg_trainees_get_logic($pdo, $menSecId, $menTid);
assert_true('Update trainee updates name and preserves phone', $goodUpd['ok'] === true && $afterUpd['trainee']['fullName'] === 'أحمد محمود حسن' && $afterUpd['trainee']['phone'] === '01011112222');

// 6. Update validation rejects empty name
$badUpd = jg_trainees_update_logic($pdo, $menSecId, $menTid, array('fullName' => ''));
assert_true('Update trainee rejects empty fullName', $badUpd['ok'] === false && $badUpd['status'] === 400);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
