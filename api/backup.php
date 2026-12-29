<?php
/**
 * Jano Gym — Safe SQLite Backup Utility (CLI, PHP 7.4+ compatible)
 * Usage: php api/backup.php [destination_folder]
 *
 * Uses VACUUM INTO on SQLite >= 3.27.0; falls back to wal_checkpoint(TRUNCATE) + copy on older SQLite.
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

$config = jg_get_config();
$dbPath = $config['db_path'];
if (!is_file($dbPath)) {
    fwrite(STDERR, "Active database not found: {$dbPath}\n");
    exit(1);
}

$destDir = isset($argv[1]) && trim($argv[1]) !== '' ? rtrim($argv[1], "\\/") : (JANOGYM_ROOT . DIRECTORY_SEPARATOR . 'backups');
if (!is_dir($destDir) && !mkdir($destDir, 0750, true) && !is_dir($destDir)) {
    fwrite(STDERR, "Failed to create backup directory: {$destDir}\n");
    exit(1);
}

$timestamp = date('Y-m-d_H-i-s');
$target = $destDir . DIRECTORY_SEPARATOR . "janogym_backup_{$timestamp}.sqlite";

$pdo = jg_db();
$sqliteVersion = (string) $pdo->query('SELECT sqlite_version()')->fetchColumn();

if (version_compare($sqliteVersion, '3.27.0', '>=')) {
    $pdo->exec('PRAGMA wal_checkpoint(FULL);');
    $stmt = $pdo->prepare('VACUUM INTO :target');
    $stmt->execute(array(':target' => $target));
} else {
    $pdo->exec('PRAGMA wal_checkpoint(TRUNCATE);');
    if (!copy($dbPath, $target)) {
        fwrite(STDERR, "Fallback backup copy failed.\n");
        exit(1);
    }
}

if (!is_file($target) || filesize($target) <= 0) {
    fwrite(STDERR, "Backup verification failed.\n");
    exit(1);
}

// Verify integrity of the created backup
$checkPdo = new PDO('sqlite:' . $target);
$integrity = (string) $checkPdo->query('PRAGMA integrity_check;')->fetchColumn();
$checkPdo = null;
if (strtolower($integrity) !== 'ok') {
    @unlink($target);
    fwrite(STDERR, "Backup integrity check failed: {$integrity}\n");
    exit(1);
}

echo "Backup created and verified (SQLite {$sqliteVersion}): {$target} (" . filesize($target) . " bytes)\n";
