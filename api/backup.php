<?php
/**
 * Jano Gym — Safe SQLite Backup Utility (CLI, PHP 7.4+ compatible)
 * Usage: php api/backup.php [destination_folder]
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

$destDir = isset($argv[1]) && trim($argv[1]) !== '' ? rtrim($argv[1], "\\/") : (JANOGYM_ROOT . DIRECTORY_SEPARATOR . 'backups');
if (!is_dir($destDir) && !mkdir($destDir, 0750, true) && !is_dir($destDir)) {
    fwrite(STDERR, "Failed to create backup directory: {$destDir}\n");
    exit(1);
}

$timestamp = date('Y-m-d_H-i-s');
$target = $destDir . DIRECTORY_SEPARATOR . "janogym_backup_{$timestamp}.sqlite";

$pdo = jg_db();
$pdo->exec('PRAGMA wal_checkpoint(FULL);');
$stmt = $pdo->prepare('VACUUM INTO :target');
$stmt->execute(array(':target' => $target));

if (!is_file($target) || filesize($target) <= 0) {
    fwrite(STDERR, "Backup verification failed.\n");
    exit(1);
}

echo "Backup created successfully: {$target} (" . filesize($target) . " bytes)\n";
