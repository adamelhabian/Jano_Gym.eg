<?php
/**
 * Jano Gym — Database Seeder (PHP 7.4+ compatible)
 *
 * Usage:
 *   JANOGYM_MEN_PASSWORD="..." JANOGYM_WOMEN_PASSWORD="..." php api/seed.php
 *   or: php api/seed.php --men-password=... --women-password=...
 */

require_once __DIR__ . DIRECTORY_SEPARATOR . 'db.php';

function jg_seed_arg($name)
{
    global $argv;
    $prefix = '--' . $name . '=';
    if (isset($argv) && is_array($argv)) {
        foreach ($argv as $arg) {
            if (strpos($arg, $prefix) === 0) {
                return substr($arg, strlen($prefix));
            }
        }
    }
    return null;
}

function jg_seed_database(PDO $pdo, $menPassword, $womenPassword)
{
    $config = jg_get_config();
    jg_init_schema($pdo);

    $pdo->beginTransaction();
    try {
        // 1. Both sections active from day one
        $secStmt = $pdo->prepare(
            'INSERT OR IGNORE INTO sections (slug, name_ar, is_active) VALUES (:slug, :name_ar, 1)'
        );
        $secStmt->execute(array(':slug' => 'men', ':name_ar' => 'القسم الرجالي'));
        $secStmt->execute(array(':slug' => 'women', ':name_ar' => 'القسم الحريمي'));

        $idStmt = $pdo->prepare('SELECT id FROM sections WHERE slug = :slug');
        $idStmt->execute(array(':slug' => 'men'));
        $menSectionId = (int) $idStmt->fetchColumn();

        $idStmt->execute(array(':slug' => 'women'));
        $womenSectionId = (int) $idStmt->fetchColumn();

        // 2. Exactly one shared account per section (hashed passwords only)
        $accStmt = $pdo->prepare(
            'INSERT OR IGNORE INTO accounts (section_id, username, password_hash, display_name)
             VALUES (:section_id, :username, :password_hash, :display_name)'
        );
        $accStmt->execute(array(
            ':section_id' => $menSectionId,
            ':username' => 'janogym_men',
            ':password_hash' => password_hash($menPassword, PASSWORD_DEFAULT),
            ':display_name' => 'القسم الرجالي — Jano Gym',
        ));
        $accStmt->execute(array(
            ':section_id' => $womenSectionId,
            ':username' => 'janogym_women',
            ':password_hash' => password_hash($womenPassword, PASSWORD_DEFAULT),
            ':display_name' => 'القسم الحريمي — Jano Gym',
        ));

        // 3. Default settings independently for each section
        $setStmt = $pdo->prepare(
            'INSERT OR IGNORE INTO settings (section_id, setting_key, setting_value)
             VALUES (:section_id, :setting_key, :setting_value)'
        );
        foreach (array($menSectionId, $womenSectionId) as $sectionId) {
            foreach ($config['default_prices'] as $key => $value) {
                $setStmt->execute(array(
                    ':section_id' => $sectionId,
                    ':setting_key' => $key,
                    ':setting_value' => (string) $value,
                ));
            }
        }

        $pdo->commit();
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

// Run when invoked directly via CLI
if (php_sapi_name() === 'cli' && isset($argv[0]) && realpath($argv[0]) === __FILE__) {
    $menPass = getenv('JANOGYM_MEN_PASSWORD') ?: jg_seed_arg('men-password');
    $womenPass = getenv('JANOGYM_WOMEN_PASSWORD') ?: jg_seed_arg('women-password');

    if (!$menPass || !$womenPass) {
        fwrite(STDERR, "Error: Provide passwords via JANOGYM_MEN_PASSWORD and JANOGYM_WOMEN_PASSWORD env vars (or --men-password=... --women-password=...).\n");
        exit(1);
    }

    $pdo = jg_db();
    jg_seed_database($pdo, $menPass, $womenPass);
    echo "Jano Gym database initialized and seeded successfully.\n";
}
