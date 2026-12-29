<?php
/**
 * Jano Gym — Safe SQLite Restore Utility (CLI, PHP 7.4+ compatible)
 * Usage: php api/restore.php <backup_file.sqlite> [target_db_path]
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

if (!isset($argv[1]) || trim($argv[1]) === '') {
    fwrite(STDERR, "Usage: php api/restore.php <backup_file.sqlite>\n");
    exit(1);
}

$backupFile = $argv[1];
if (!is_file($backupFile) || filesize($backupFile) <= 0) {
    fwrite(STDERR, "Backup file not found or empty: {$backupFile}\n");
    exit(1);
}

$config = jg_get_config();
$targetDb = isset($argv[2]) && trim($argv[2]) !== '' ? $argv[2] : $config['db_path'];

// 1. Validate backup integrity & required tables BEFORE touching active DB
try {
    $bPdo = new PDO('sqlite:' . $backupFile);
    $bPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $integrity = (string) $bPdo->query('PRAGMA integrity_check;')->fetchColumn();
    if (strtolower($integrity) !== 'ok') {
        fwrite(STDERR, "Backup integrity check failed: {$integrity}\n");
        exit(1);
    }
    $tables = $bPdo->query("SELECT name FROM sqlite_master WHERE type='table'")->fetchAll(PDO::FETCH_COLUMN);
    $required = array('sections', 'accounts', 'settings', 'trainees', 'subscriptions', 'attendance', 'payments', 'expenses', 'service_sales', 'debt_cancellations');
    $missing = array_diff($required, $tables);
    $bPdo = null;
    if (count($missing) > 0) {
        fwrite(STDERR, 'Backup is missing required tables: ' . implode(', ', $missing) . "\n");
        exit(1);
    }
} catch (Exception $e) {
    fwrite(STDERR, 'Invalid SQLite backup file: ' . $e->getMessage() . "\n");
    exit(1);
}

// 2. Preserve current active database as a recoverable pre-restore backup
$targetDir = dirname($targetDb);
if (!is_dir($targetDir)) {
    mkdir($targetDir, 0750, true);
}
if (is_file($targetDb)) {
    $safetyCopy = $targetDb . '.pre_restore_' . date('Y-m-d_H-i-s') . '.bak';
    if (!copy($targetDb, $safetyCopy)) {
        fwrite(STDERR, "Failed to create safety copy of active database.\n");
        exit(1);
    }
    echo "Safety copy saved: {$safetyCopy}\n";
}

// 3. Remove stale WAL/SHM files and replace active database
@unlink($targetDb . '-wal');
@unlink($targetDb . '-shm');
if (!copy($backupFile, $targetDb)) {
    fwrite(STDERR, "Failed to restore backup file into: {$targetDb}\n");
    exit(1);
}

echo "Database restored successfully from: {$backupFile}\n";
