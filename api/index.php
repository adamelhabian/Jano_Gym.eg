<?php
/**
 * Jano Gym — Single REST API Front Controller (PHP 7.4+ compatible)
 */

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'helpers.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'auth.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'subscriptions.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'attendance.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'accounts.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'quick-services.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'settings.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'dashboard.php';

$method = isset($_SERVER['REQUEST_METHOD']) ? strtoupper($_SERVER['REQUEST_METHOD']) : 'GET';
$rawUri = isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/';
$path = parse_url($rawUri, PHP_URL_PATH);
$path = rtrim((string) $path, '/');
if ($path === '') {
    $path = '/';
}

// Strip optional /api prefix for flexible deployment under /api or router script
if (strpos($path, '/api/') === 0) {
    $route = substr($path, 4);
} elseif ($path === '/api') {
    $route = '/';
} else {
    $route = $path;
}

$routes = array(
    '/auth/login' => array('POST' => 'jg_handle_auth_login'),
    '/auth/logout' => array('POST' => 'jg_handle_auth_logout'),
    '/auth/me' => array('GET' => 'jg_handle_auth_me'),
    '/auth/change-password' => array('POST' => 'jg_handle_auth_change_password'),
    '/dashboard' => array('GET' => 'jg_handle_dashboard'),
    '/trainees' => array(
        'GET' => 'jg_handle_trainees_list',
        'POST' => 'jg_handle_trainees_create',
        'PUT' => 'jg_handle_trainees_update',
    ),
    '/trainees/profile' => array('GET' => 'jg_handle_trainees_get'),
    '/subscriptions' => array(
        'GET' => 'jg_handle_sub_list',
        'POST' => 'jg_handle_sub_create',
    ),
    '/subscriptions/detail' => array('GET' => 'jg_handle_sub_get'),
    '/subscriptions/quote' => array('GET' => 'jg_handle_sub_quote'),
    '/subscriptions/renew' => array('POST' => 'jg_handle_sub_renew'),
    '/subscriptions/migrate' => array('POST' => 'jg_handle_sub_migrate'),
    '/attendance' => array('GET' => 'jg_handle_att_list'),
    '/attendance/search' => array('GET' => 'jg_handle_att_search'),
    '/attendance/status' => array('GET' => 'jg_handle_att_status'),
    '/attendance/check-in' => array('POST' => 'jg_handle_att_checkin'),
    '/accounts' => array('GET' => 'jg_handle_acc_overview'),
    '/accounts/income' => array('POST' => 'jg_handle_acc_income'),
    '/accounts/expense' => array('POST' => 'jg_handle_acc_expense'),
    '/accounts/collect-debt' => array('POST' => 'jg_handle_acc_collect_debt'),
    '/accounts/cancel-debt' => array('POST' => 'jg_handle_acc_cancel_debt'),
    '/quick-services' => array(
        'GET' => 'jg_handle_qs_list',
        'POST' => 'jg_handle_qs_create',
    ),
    '/settings' => array(
        'GET' => 'jg_handle_settings_get',
        'PUT' => 'jg_handle_settings_update',
    ),
);

if (!isset($routes[$route])) {
    jg_error_response('المسار المطلوب غير موجود.', 404);
}

if (!isset($routes[$route][$method])) {
    jg_error_response('طريقة الطلب غير مدعومة لهذا المسار.', 405);
}

try {
    $handler = $routes[$route][$method];
    $handler();
} catch (Exception $e) {
    error_log('Jano Gym API error: ' . $e->getMessage());
    jg_error_response('حدث خطأ داخلي في الخادم.', 500);
}
