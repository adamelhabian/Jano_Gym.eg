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

/**
 * Returns the authenticated section_id strictly from the PHP session.
 * Never trusts client-supplied section IDs or headers.
 */
function jg_require_auth_section_id()
{
    jg_start_session();
    if (!isset($_SESSION['account_id']) || !isset($_SESSION['section_id'])) {
        jg_error_response('يرجى تسجيل الدخول أولاً.', 401);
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
