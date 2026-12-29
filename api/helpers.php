<?php
/**
 * Jano Gym — API Helpers (PHP 7.4+ compatible)
 */

function jg_json_response($data, $statusCode = 200)
{
    http_response_code((int) $statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function jg_error_response($message, $statusCode = 400, $errors = null)
{
    $payload = array(
        'ok' => false,
        'message' => (string) $message,
    );
    if ($errors !== null) {
        $payload['errors'] = $errors;
    }
    jg_json_response($payload, $statusCode);
}

function jg_read_json()
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return array();
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jg_error_response('بيانات JSON غير صالحة.', 400);
    }
    return $decoded;
}

function jg_start_session()
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $config = jg_get_config();
    $sess = $config['session'];
    session_name($sess['name']);
    ini_set('session.use_strict_mode', $sess['use_strict_mode'] ? '1' : '0');
    session_set_cookie_params(array(
        'lifetime' => 0,
        'path' => '/',
        'httponly' => (bool) $sess['cookie_httponly'],
        'samesite' => $sess['cookie_samesite'],
    ));
    session_start();
}

function jg_launch_epoch_path()
{
    $config = jg_get_config();
    return dirname($config['db_path']) . DIRECTORY_SEPARATOR . 'launch.epoch';
}

function jg_get_launch_epoch()
{
    $path = jg_launch_epoch_path();
    if (!is_file($path)) {
        return '';
    }
    $val = @file_get_contents($path);
    return $val !== false ? trim($val) : '';
}

function jg_bump_launch_epoch()
{
    $path = jg_launch_epoch_path();
    $dir = dirname($path);
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
    }
    $epoch = bin2hex(random_bytes(16));
    file_put_contents($path, $epoch, LOCK_EX);
    return $epoch;
}

/**
 * Returns the authenticated section_id strictly from the PHP session.
 * Never trusts client-supplied section IDs or headers.
 * Invalidates sessions created before the latest application launch.
 */
function jg_require_auth_section_id()
{
    jg_start_session();
    if (!isset($_SESSION['account_id']) || !isset($_SESSION['section_id'])) {
        jg_error_response('يرجى تسجيل الدخول أولاً.', 401);
    }
    $currentEpoch = jg_get_launch_epoch();
    $sessionEpoch = isset($_SESSION['launch_epoch']) ? (string) $_SESSION['launch_epoch'] : '';
    if ($currentEpoch !== '' && $sessionEpoch !== $currentEpoch) {
        jg_destroy_session();
        jg_error_response('تم إعادة تشغيل التطبيق — يرجى تسجيل الدخول مرة أخرى.', 401);
    }
    return (int) $_SESSION['section_id'];
}

function jg_validate_required($value, $label)
{
    if ($value === null || trim((string) $value) === '') {
        return $label . ' مطلوب.';
    }
    return null;
}

function jg_validate_positive_number($value, $label)
{
    if ($value === null || !is_numeric($value) || (float) $value <= 0) {
        return $label . ' يجب أن يكون رقماً أكبر من صفر.';
    }
    return null;
}

function jg_validate_non_negative_number($value, $label)
{
    if ($value === null || !is_numeric($value) || (float) $value < 0) {
        return $label . ' يجب أن يكون رقماً غير سالب.';
    }
    return null;
}

function jg_get_csrf_token()
{
    jg_start_session();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function jg_require_csrf($providedToken = null)
{
    jg_start_session();
    $sessionToken = isset($_SESSION['csrf_token']) ? $_SESSION['csrf_token'] : '';
    if ($providedToken === null) {
        $providedToken = isset($_SERVER['HTTP_X_CSRF_TOKEN']) ? $_SERVER['HTTP_X_CSRF_TOKEN'] : '';
    }
    if ($sessionToken === '' || $providedToken === '' || !hash_equals($sessionToken, (string) $providedToken)) {
        jg_error_response('رمز الحماية (CSRF) غير صالح.', 403);
    }
}

function jg_destroy_session()
{
    jg_start_session();
    $_SESSION = array();
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }
    session_destroy();
}
