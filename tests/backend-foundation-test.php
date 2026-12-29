<?php
/**
 * Jano Gym — Backend Foundation CLI Test (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'TestMenPass!1', 'TestWomenPass!2');

// 1. Tables created
$tables = $pdo->query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")->fetchAll(PDO::FETCH_COLUMN);
$expected = array('accounts', 'attendance', 'debt_cancellations', 'expenses', 'payments', 'sections', 'service_sales', 'settings', 'subscriptions', 'trainees');
$missing = array_diff($expected, $tables);
assert_true('All required SQLite tables created', count($missing) === 0);

// 2. Both sections active
$sections = $pdo->query('SELECT slug, is_active FROM sections ORDER BY slug')->fetchAll();
assert_true('Exactly 2 active sections (men & women)', count($sections) === 2 && $sections[0]['slug'] === 'men' && (int)$sections[0]['is_active'] === 1 && $sections[1]['slug'] === 'women' && (int)$sections[1]['is_active'] === 1);

// 3. Exactly 2 shared accounts with hashed passwords
$accounts = $pdo->query('SELECT username, password_hash, section_id FROM accounts ORDER BY username')->fetchAll();
assert_true('Exactly 2 section accounts created', count($accounts) === 2);
assert_true('Men password is securely hashed (not plaintext)', $accounts[0]['password_hash'] !== 'TestMenPass!1' && password_verify('TestMenPass!1', $accounts[0]['password_hash']));
assert_true('Women password is securely hashed (not plaintext)', $accounts[1]['password_hash'] !== 'TestWomenPass!2' && password_verify('TestWomenPass!2', $accounts[1]['password_hash']));

// 4. Foreign keys enforced
$fkFailed = false;
try {
    $pdo->exec("INSERT INTO trainees (section_id, full_name) VALUES (9999, 'Invalid')");
} catch (PDOException $e) {
    $fkFailed = true;
}
assert_true('Foreign key constraints reject invalid section_id', $fkFailed);

// 5. Default settings seeded independently per section
$settingsCount = (int) $pdo->query('SELECT COUNT(*) FROM settings')->fetchColumn();
assert_true('Default 5 price settings seeded for both sections (10 rows)', $settingsCount === 10);

// 6. Section data isolation
$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();
$ins = $pdo->prepare('INSERT INTO trainees (section_id, full_name) VALUES (:sid, :name)');
$ins->execute(array(':sid' => $menSecId, ':name' => 'أحمد رجالي'));
$ins->execute(array(':sid' => $womenSecId, ':name' => 'سارة حريمي'));

$sel = $pdo->prepare('SELECT full_name FROM trainees WHERE section_id = :sid');
$sel->execute(array(':sid' => $menSecId));
$menList = $sel->fetchAll(PDO::FETCH_COLUMN);
$sel->execute(array(':sid' => $womenSecId));
$womenList = $sel->fetchAll(PDO::FETCH_COLUMN);
assert_true('Section queries strictly isolate Men and Women trainees', $menList === array('أحمد رجالي') && $womenList === array('سارة حريمي'));

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
