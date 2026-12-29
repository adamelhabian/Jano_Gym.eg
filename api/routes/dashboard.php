<?php
/**
 * Jano Gym — Dashboard Route Handler (PHP 7.4+ compatible)
 */

function jg_dashboard_summary_logic(PDO $pdo, $sectionId, $refDate = null)
{
    $sec = (int) $sectionId;
    $today = $refDate !== null ? $refDate : date('Y-m-d');
    $monthPrefix = substr($today, 0, 7);

    // 1. Settings
    $settingsRes = jg_settings_get_logic($pdo, $sec);
    $settings = $settingsRes['settings'];

    // 2. Today's attendance count
    $attCountStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM attendance WHERE section_id = :section_id AND attended_at LIKE :today_prefix'
    );
    $attCountStmt->execute(array(':section_id' => $sec, ':today_prefix' => $today . '%'));
    $todayAttendance = (int) $attCountStmt->fetchColumn();

    // 3. New trainees this month
    $newStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM trainees WHERE section_id = :section_id AND created_at LIKE :month_prefix'
    );
    $newStmt->execute(array(':section_id' => $sec, ':month_prefix' => $monthPrefix . '%'));
    $newThisMonth = (int) $newStmt->fetchColumn();

    // 4. Active trainees & expiring today (latest subscription per trainee in one query)
    $subStmt = $pdo->prepare(
        'SELECT s.trainee_id, s.total_sessions, s.used_sessions, s.end_date
         FROM subscriptions s
         INNER JOIN (
             SELECT trainee_id, MAX(id) AS max_id
             FROM subscriptions
             WHERE section_id = :section_id
             GROUP BY trainee_id
         ) latest ON latest.max_id = s.id'
    );
    $subStmt->execute(array(':section_id' => $sec));
    $latestSubs = $subStmt->fetchAll();

    $activeTrainees = 0;
    $expiringToday = 0;
    foreach ($latestSubs as $s) {
        if (jg_att_subscription_status($s, $today) === 'active') {
            $activeTrainees++;
        }
        if ($s['end_date'] === $today) {
            $expiringToday++;
        }
    }

    // 5. Recent attendance (latest 5 records)
    $recStmt = $pdo->prepare(
        'SELECT a.trainee_id, t.full_name, a.attended_at, a.attendance_type
         FROM attendance a
         INNER JOIN trainees t ON t.id = a.trainee_id
         WHERE a.section_id = :section_id
         ORDER BY a.attended_at DESC, a.id DESC
         LIMIT 5'
    );
    $recStmt->execute(array(':section_id' => $sec));
    $recentRows = array();
    foreach ($recStmt->fetchAll() as $r) {
        $parts = explode(' ', (string) $r['attended_at']);
        $recentRows[] = array(
            'traineeId' => (int) $r['trainee_id'],
            'name' => $r['full_name'],
            'time' => isset($parts[1]) ? $parts[1] : $r['attended_at'],
            'attendedAt' => $r['attended_at'],
            'type' => $r['attendance_type'],
        );
    }

    return array(
        'ok' => true,
        'status' => 200,
        'today' => $today,
        'todayAttendance' => $todayAttendance,
        'activeTrainees' => $activeTrainees,
        'newThisMonth' => $newThisMonth,
        'expiringToday' => $expiringToday,
        'settings' => $settings,
        'recentAttendance' => $recentRows,
    );
}

function jg_handle_dashboard()
{
    $sec = jg_require_auth_section_id();
    $res = jg_dashboard_summary_logic(jg_db(), $sec);
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
