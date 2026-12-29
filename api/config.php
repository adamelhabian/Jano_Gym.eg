<?php
/**
 * Jano Gym — Backend Configuration (PHP 7.4+ compatible)
 */

if (!defined('JANOGYM_ROOT')) {
    define('JANOGYM_ROOT', dirname(__DIR__));
}

$config = array(
    'app_name' => 'Jano Gym',
    'db_path' => getenv('JANOGYM_DB_PATH') ?: (JANOGYM_ROOT . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'janogym.sqlite'),
    'schema_path' => __DIR__ . DIRECTORY_SEPARATOR . 'schema.sql',
    'timezone' => 'Africa/Cairo',
    'session' => array(
        'name' => 'JANOGYM_SESSID',
        'cookie_httponly' => true,
        'cookie_samesite' => 'Lax',
        'use_strict_mode' => true,
    ),
    'default_prices' => array(
        'plan_day_by_day_price' => '300',
        'plan_daily_price' => '450',
        'single_session_price' => '50',
        'sauna_steam_price' => '150',
        'jacuzzi_price' => '150',
    ),
);

date_default_timezone_set($config['timezone']);

// Safe local production error handling: log errors, do not leak stack traces in JSON responses
error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

return $config;
