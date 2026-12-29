<?php
/**
 * Jano Gym — Bump Application Launch Epoch (CLI, PHP 7.4+ compatible)
 * Invalidates all sessions from previous application launches without deleting business data.
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';
require_once __DIR__ . DIRECTORY_SEPARATOR . 'helpers.php';

jg_bump_launch_epoch();
