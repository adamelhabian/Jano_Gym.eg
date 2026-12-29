<?php
/**
 * Jano Gym — Real HTTP Integration Test against php -S router.php
 */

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

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_http_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    @unlink($tmpDb);
}

// Seed temp DB
putenv('JANOGYM_DB_PATH=' . $tmpDb);
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
jg_seed_database(jg_db($tmpDb), 'MenPass!1', 'WomenPass!2');

$port = 8789;
$base = "http://127.0.0.1:{$port}";
$root = dirname(__DIR__);
$cmd = "php -S 127.0.0.1:{$port} router.php";

$descriptors = array(
    0 => array('pipe', 'r'),
    1 => array('file', 'NUL', 'w'),
    2 => array('file', 'NUL', 'w'),
);
$env = array_merge($_ENV, array('JANOGYM_DB_PATH' => $tmpDb, 'SystemRoot' => getenv('SystemRoot'), 'PATH' => getenv('PATH')));
$proc = proc_open($cmd, $descriptors, $pipes, $root, $env);
if (!is_resource($proc)) {
    fwrite(STDERR, "Failed to start built-in PHP server.\n");
    exit(1);
}

// Wait briefly for server to listen
$ready = false;
for ($i = 0; $i < 20; $i++) {
    $fp = @fsockopen('127.0.0.1', $port, $errno, $errstr, 0.2);
    if ($fp) {
        fclose($fp);
        $ready = true;
        break;
    }
    usleep(100000);
}
if (!$ready) {
    proc_terminate($proc);
    fwrite(STDERR, "PHP server did not start in time.\n");
    exit(1);
}

$cookie = '';

function http_req($method, $path, $body = null, $csrf = '')
{
    global $base, $cookie;
    $headers = array('Accept: application/json');
    if ($cookie !== '') {
        $headers[] = 'Cookie: ' . $cookie;
    }
    if ($csrf !== '') {
        $headers[] = 'X-CSRF-Token: ' . $csrf;
    }
    $content = null;
    if ($body !== null) {
        $headers[] = 'Content-Type: application/json';
        $content = json_encode($body);
    }
    $ctx = stream_context_create(array(
        'http' => array(
            'method' => $method,
            'header' => implode("\r\n", $headers) . "\r\n",
            'content' => $content,
            'ignore_errors' => true,
            'timeout' => 5,
        ),
    ));
    $raw = @file_get_contents($base . $path, false, $ctx);
    $status = 0;
    if (isset($http_response_header) && is_array($http_response_header)) {
        foreach ($http_response_header as $h) {
            if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) {
                $status = (int) $m[1];
            } elseif (stripos($h, 'Set-Cookie:') === 0) {
                $kv = explode(';', trim(substr($h, 11)));
                if (isset($kv[0]) && strpos($kv[0], 'JANOGYM_SESSID=') === 0) {
                    $cookie = $kv[0];
                }
            }
        }
    }
    $json = $raw !== false ? json_decode($raw, true) : null;
    return array('status' => $status, 'raw' => $raw, 'json' => $json);
}

try {
    // 1. Private files blocked by router.php
    assert_true('router.php blocks /api/config.php', http_req('GET', '/api/config.php')['status'] === 404 || http_req('GET', '/api/config.php')['status'] === 403);
    assert_true('router.php blocks /storage/janogym.sqlite', http_req('GET', '/storage/janogym.sqlite')['status'] === 403);
    assert_true('router.php serves index.html', http_req('GET', '/index.html')['status'] === 200);

    // 2. Unauthenticated /api/auth/me returns 401
    assert_true('Unauthenticated /api/auth/me returns 401', http_req('GET', '/api/auth/me')['status'] === 401);

    // 3. Login Men
    $login = http_req('POST', '/api/auth/login', array('username' => 'janogym_men', 'password' => 'MenPass!1'));
    $csrf = isset($login['json']['csrfToken']) ? $login['json']['csrfToken'] : '';
    assert_true('POST /api/auth/login succeeds with CSRF token', $login['status'] === 200 && $csrf !== '' && $login['json']['section']['slug'] === 'men');

    // 4. CSRF protection on state-changing request
    $noCsrf = http_req('POST', '/api/trainees', array('fullName' => 'No CSRF'));
    assert_true('POST /api/trainees without CSRF returns 403', $noCsrf['status'] === 403);

    // 5. Create trainee + subscription + check-in + dashboard + accounts + quick service + settings
    $tr = http_req('POST', '/api/trainees', array('fullName' => 'أحمد تكامل'), $csrf);
    $tid = $tr['json']['trainee']['id'];
    assert_true('POST /api/trainees creates trainee', $tr['status'] === 201 && $tid > 0);

    $sub = http_req('POST', '/api/subscriptions', array('traineeId' => $tid, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'paidAmount' => 100), $csrf);
    $subId = $sub['json']['subscription']['id'];
    assert_true('POST /api/subscriptions creates partial-paid subscription', $sub['status'] === 200 && (float)$sub['json']['subscription']['remaining_debt'] === 200.0);

    $att = http_req('POST', '/api/attendance/check-in', array('traineeId' => $tid), $csrf);
    assert_true('POST /api/attendance/check-in deducts 1 session', $att['status'] === 201 && $att['json']['remainingAfter'] === 11);

    $dash = http_req('GET', '/api/dashboard');
    assert_true('GET /api/dashboard returns live metrics', $dash['status'] === 200 && $dash['json']['todayAttendance'] === 1 && $dash['json']['activeTrainees'] === 1);

    $dc = http_req('POST', '/api/accounts/collect-debt', array('traineeId' => $tid, 'subscriptionId' => $subId, 'amount' => 50), $csrf);
    assert_true('POST /api/accounts/collect-debt reduces debt to 150', $dc['status'] === 201 && (float)$dc['json']['remainingDebt'] === 150.0);

    $qs = http_req('POST', '/api/quick-services', array('serviceKey' => 'single_session', 'traineeName' => '', 'amount' => 50, 'date' => date('Y-m-d')), $csrf);
    assert_true('POST /api/quick-services allows empty name for single_session', $qs['status'] === 201);

    $st = http_req('PUT', '/api/settings', array('single_session_price' => 65), $csrf);
    assert_true('PUT /api/settings updates price', $st['status'] === 200 && (float)$st['json']['settings']['single_session_price'] === 65.0);

    // 5b. Relaunch epoch invalidation: bumping launch.epoch rejects old session cookie with 401
    $epochPath = dirname($tmpDb) . DIRECTORY_SEPARATOR . 'launch.epoch';
    file_put_contents($epochPath, bin2hex(random_bytes(16)), LOCK_EX);
    assert_true('Bumping launch epoch invalidates previous session cookie (401)', http_req('GET', '/api/auth/me')['status'] === 401);

    // Re-login after relaunch succeeds
    $relogin = http_req('POST', '/api/auth/login', array('username' => 'janogym_men', 'password' => 'MenPass!1'));
    $csrf = isset($relogin['json']['csrfToken']) ? $relogin['json']['csrfToken'] : '';
    assert_true('Re-login after relaunch succeeds and restores access', $relogin['status'] === 200 && http_req('GET', '/api/auth/me')['status'] === 200);
    @unlink($epochPath);

    // 6. Logout invalidates session
    $out = http_req('POST', '/api/auth/logout', array(), $csrf);
    assert_true('POST /api/auth/logout succeeds and invalidates /auth/me', $out['status'] === 200 && http_req('GET', '/api/auth/me')['status'] === 401);
} finally {
    @proc_terminate($proc);
    @proc_close($proc);
    @unlink($tmpDb);
    @unlink($tmpDb . '-wal');
    @unlink($tmpDb . '-shm');
}

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
