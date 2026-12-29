<?php
/**
 * Jano Gym — Backend Auth Phase 2 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'auth.php';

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_auth_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!123', 'WomenPass!456');

// Prevent header warnings in CLI session tests
if (session_status() !== PHP_SESSION_ACTIVE) {
    @session_start();
}
$initialSid = session_id();

// 1. Successful Men login
$menLogin = jg_auth_login_logic($pdo, 'janogym_men', 'MenPass!123');
$menSid = session_id();
assert_true('Men login succeeds and returns men section + CSRF token', $menLogin['ok'] === true && $menLogin['section']['slug'] === 'men' && !empty($menLogin['csrfToken']));

// 2. Session regeneration on login
assert_true('Session ID regenerated on login', $menSid !== '' && $menSid !== $initialSid);

// 3. Section identity cannot be overridden by request header
$_SERVER['HTTP_X_JANO_SECTION'] = 'women';
$authInfo = jg_auth_fetch_account_info($pdo, $_SESSION['account_id'], $_SESSION['section_id']);
assert_true('Authenticated session ignores X-Jano-Section header override', $authInfo !== null && $authInfo['section']['slug'] === 'men');

// 4. CSRF check helper
$csrfToken = $_SESSION['csrf_token'];
assert_true('CSRF token matches session token', hash_equals($csrfToken, jg_get_csrf_token()));

// 5. Incorrect password rejected
$badPass = jg_auth_login_logic($pdo, 'janogym_men', 'WrongPass');
assert_true('Incorrect password rejected with 401', $badPass['ok'] === false && $badPass['status'] === 401);

// 6. Unknown account rejected
$unknown = jg_auth_login_logic($pdo, 'no_such_user', 'MenPass!123');
assert_true('Unknown account rejected with 401', $unknown['ok'] === false && $unknown['status'] === 401);

// 7. Successful Women login
$womenLogin = jg_auth_login_logic($pdo, 'janogym_women', 'WomenPass!456');
assert_true('Women login succeeds and returns women section', $womenLogin['ok'] === true && $womenLogin['section']['slug'] === 'women');

// 8. Change password (wrong current rejected, valid succeeds, new password works)
$badCurr = jg_auth_change_password_logic($pdo, $_SESSION['account_id'], $_SESSION['section_id'], 'WrongCurr', 'NewPass!789');
assert_true('Change password rejects wrong current password', $badCurr['ok'] === false && $badCurr['status'] === 400);

$goodChange = jg_auth_change_password_logic($pdo, $_SESSION['account_id'], $_SESSION['section_id'], 'WomenPass!456', 'NewPass!789');
assert_true('Change password succeeds with valid current password', $goodChange['ok'] === true);

$reLoginOld = jg_auth_login_logic($pdo, 'janogym_women', 'WomenPass!456');
$reLoginNew = jg_auth_login_logic($pdo, 'janogym_women', 'NewPass!789');
assert_true('Old password rejected and new password accepted after change', $reLoginOld['ok'] === false && $reLoginNew['ok'] === true);

// 9. Logout clears session
@jg_destroy_session();
assert_true('Logout clears session data', empty($_SESSION));

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
