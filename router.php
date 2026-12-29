<?php
/**
 * Jano Gym — Lightweight Local Router for PHP Built-in Server (PHP 7.4+ compatible)
 *
 * Usage:
 *   php -S 127.0.0.1:8080 router.php
 */

$uri = isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/';
$path = parse_url($uri, PHP_URL_PATH);
$path = rawurldecode((string) $path);

// 1. Route /api and /api/* to the REST API front controller
if ($path === '/api' || strpos($path, '/api/') === 0) {
    require __DIR__ . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'index.php';
    return true;
}

// 2. Block direct HTTP access to private/internal paths
$blockedPrefixes = array(
    '/storage',
    '/tests',
    '/api',
    '/.git',
);
$lowerPath = strtolower($path);
foreach ($blockedPrefixes as $prefix) {
    if ($lowerPath === $prefix || strpos($lowerPath, $prefix . '/') === 0) {
        http_response_code(403);
        echo 'Forbidden';
        return true;
    }
}

$blockedExts = array('sqlite', 'sqlite3', 'db', 'sql', 'php', 'bat', 'vbs', 'md');
$ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
if (in_array($ext, $blockedExts, true)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}

// 3. Serve existing static frontend files and assets
$fullPath = realpath(__DIR__ . $path);
$rootReal = realpath(__DIR__);
if ($fullPath !== false && $rootReal !== false && strpos($fullPath, $rootReal) === 0 && is_file($fullPath)) {
    return false;
}

// 4. Fallback to index.html for direct app routes/refreshes
$indexFile = __DIR__ . DIRECTORY_SEPARATOR . 'index.html';
if (is_file($indexFile)) {
    header('Content-Type: text/html; charset=UTF-8');
    readfile($indexFile);
    return true;
}

http_response_code(404);
echo 'Not Found';
return true;
