<?php
/**
 * Jano Gym — PDO SQLite Connection & Initialization (PHP 7.4+ compatible)
 */

function jg_get_config()
{
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . DIRECTORY_SEPARATOR . 'config.php';
    }
    return $config;
}

function jg_db($overridePath = null)
{
    static $connections = array();
    $config = jg_get_config();
    $dbPath = $overridePath !== null ? $overridePath : $config['db_path'];

    if (isset($connections[$dbPath])) {
        return $connections[$dbPath];
    }

    $dir = dirname($dbPath);
    if (!is_dir($dir)) {
        if (!mkdir($dir, 0750, true) && !is_dir($dir)) {
            throw new RuntimeException('Failed to create database directory: ' . $dir);
        }
    }

    $pdo = new PDO('sqlite:' . $dbPath);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON;');
    $pdo->exec('PRAGMA journal_mode = WAL;');

    $connections[$dbPath] = $pdo;
    return $pdo;
}

function jg_init_schema(PDO $pdo)
{
    $config = jg_get_config();
    $schemaPath = $config['schema_path'];
    if (!is_file($schemaPath)) {
        throw new RuntimeException('Schema file not found: ' . $schemaPath);
    }
    $sql = file_get_contents($schemaPath);
    if ($sql === false) {
        throw new RuntimeException('Failed to read schema file.');
    }
    $pdo->exec($sql);
}
