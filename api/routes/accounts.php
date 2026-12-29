<?php
/**
 * Jano Gym — Accounts & Debt Route Handlers (PHP 7.4+ compatible)
 */

function jg_acc_date_range($period, $fromCustom = '', $toCustom = '')
{
    $today = date('Y-m-d');
    if ($period === 'today') {
        return array('from' => $today, 'to' => $today);
    }
    if ($period === 'week') {
        return array('from' => date('Y-m-d', strtotime('-6 days')), 'to' => $today);
    }
    if ($period === 'month') {
        return array('from' => substr($today, 0, 7) . '-01', 'to' => $today);
    }
    if ($period === 'year') {
        return array('from' => substr($today, 0, 4) . '-01-01', 'to' => $today);
    }
    $from = trim((string) $fromCustom) !== '' ? trim((string) $fromCustom) : (substr($today, 0, 7) . '-01');
    $to = trim((string) $toCustom) !== '' ? trim((string) $toCustom) : $today;
    return array('from' => $from, 'to' => $to);
}

function jg_acc_overview_logic(PDO $pdo, $sectionId, $period = 'month', $fromCustom = '', $toCustom = '')
{
    $sec = (int) $sectionId;
    $range = jg_acc_date_range($period, $fromCustom, $toCustom);

    $pStmt = $pdo->prepare(
        'SELECT * FROM payments WHERE section_id = :section_id AND paid_at >= :from AND paid_at <= :to ORDER BY paid_at DESC, id DESC'
    );
    $pStmt->execute(array(':section_id' => $sec, ':from' => $range['from'], ':to' => $range['to']));
    $payments = $pStmt->fetchAll();

    $eStmt = $pdo->prepare(
        'SELECT * FROM expenses WHERE section_id = :section_id AND spent_at >= :from AND spent_at <= :to ORDER BY spent_at DESC, id DESC'
    );
    $eStmt->execute(array(':section_id' => $sec, ':from' => $range['from'], ':to' => $range['to']));
    $expenses = $eStmt->fetchAll();

    $totalIncome = 0.0;
    $totalExpense = 0.0;
    $movements = array();

    foreach ($payments as $p) {
        $amt = (float) $p['amount'];
        $totalIncome += $amt;
        $movements[] = array(
            'id' => (int) $p['id'],
            'date' => $p['paid_at'],
            'description' => $p['description'],
            'type' => 'وارد',
            'source' => $p['source'],
            'amount' => $amt,
            'isIncome' => true,
        );
    }
    foreach ($expenses as $e) {
        $amt = (float) $e['amount'];
        $totalExpense += $amt;
        $movements[] = array(
            'id' => (int) $e['id'],
            'date' => $e['spent_at'],
            'description' => $e['title'],
            'type' => 'مصروف',
            'source' => 'expense',
            'amount' => $amt,
            'isIncome' => false,
        );
    }

    usort($movements, function ($a, $b) {
        if ($a['date'] === $b['date']) {
            return $b['id'] - $a['id'];
        }
        return $a['date'] < $b['date'] ? 1 : -1;
    });

    $dStmt = $pdo->prepare(
        'SELECT s.id AS sub_id, s.trainee_id, t.full_name, s.plan_name, s.start_date, s.total_price, s.paid_amount, s.remaining_debt
         FROM subscriptions s
         INNER JOIN trainees t ON t.id = s.trainee_id
         WHERE s.section_id = :section_id AND s.remaining_debt > 0
         ORDER BY s.id DESC'
    );
    $dStmt->execute(array(':section_id' => $sec));
    $debts = $dStmt->fetchAll();
    $totalDebts = 0.0;
    foreach ($debts as $d) {
        $totalDebts += (float) $d['remaining_debt'];
    }

    $cStmt = $pdo->prepare('SELECT * FROM debt_cancellations WHERE section_id = :section_id ORDER BY id DESC');
    $cStmt->execute(array(':section_id' => $sec));

    return array(
        'ok' => true,
        'status' => 200,
        'range' => $range,
        'totalIncome' => round($totalIncome, 2),
        'totalExpense' => round($totalExpense, 2),
        'net' => round($totalIncome - $totalExpense, 2),
        'movements' => $movements,
        'debts' => $debts,
        'totalDebts' => round($totalDebts, 2),
        'cancellations' => $cStmt->fetchAll(),
    );
}

function jg_acc_add_income_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $title = isset($data['title']) ? trim((string) $data['title']) : '';
    $amount = isset($data['amount']) ? (float) $data['amount'] : 0.0;
    $date = isset($data['date']) && trim((string) $data['date']) !== '' ? trim((string) $data['date']) : date('Y-m-d');
    $notes = isset($data['notes']) ? trim((string) $data['notes']) : '';

    if ($title === '') {
        return array('ok' => false, 'status' => 400, 'message' => 'اسم الوارد مطلوب.');
    }
    if ($amount <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'أدخل قيمة صحيحة أكبر من صفر.');
    }

    $stmt = $pdo->prepare(
        'INSERT INTO payments (section_id, trainee_id, subscription_id, description, amount, source, notes, paid_at)
         VALUES (:section_id, NULL, NULL, :description, :amount, :source, :notes, :paid_at)'
    );
    $stmt->execute(array(
        ':section_id' => $sec,
        ':description' => $title,
        ':amount' => round($amount, 2),
        ':source' => 'manual',
        ':notes' => $notes,
        ':paid_at' => $date,
    ));

    return array('ok' => true, 'status' => 201, 'id' => (int) $pdo->lastInsertId());
}

function jg_acc_add_expense_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $title = isset($data['title']) ? trim((string) $data['title']) : '';
    $details = isset($data['details']) ? trim((string) $data['details']) : '';
    $amount = isset($data['amount']) ? (float) $data['amount'] : 0.0;
    $date = isset($data['date']) && trim((string) $data['date']) !== '' ? trim((string) $data['date']) : date('Y-m-d');

    if ($title === '') {
        return array('ok' => false, 'status' => 400, 'message' => 'اسم المصروف مطلوب.');
    }
    if ($amount <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'أدخل مبلغاً صحيحاً أكبر من صفر.');
    }

    $stmt = $pdo->prepare(
        'INSERT INTO expenses (section_id, title, details, amount, spent_at)
         VALUES (:section_id, :title, :details, :amount, :spent_at)'
    );
    $stmt->execute(array(
        ':section_id' => $sec,
        ':title' => $title,
        ':details' => $details,
        ':amount' => round($amount, 2),
        ':spent_at' => $date,
    ));

    return array('ok' => true, 'status' => 201, 'id' => (int) $pdo->lastInsertId());
}

function jg_acc_collect_debt_logic(PDO $pdo, $sectionId, $data)
{
    $sec = (int) $sectionId;
    $tid = isset($data['traineeId']) ? (int) $data['traineeId'] : 0;
    $subId = isset($data['subscriptionId']) ? (int) $data['subscriptionId'] : 0;
    $amount = isset($data['amount']) ? round((float) $data['amount'], 2) : 0.0;
    $notes = isset($data['notes']) ? trim((string) $data['notes']) : '';
    $paidAt = isset($data['date']) && trim((string) $data['date']) !== '' ? trim((string) $data['date']) : date('Y-m-d');

    if ($amount <= 0) {
        return array('ok' => false, 'status' => 400, 'message' => 'أدخل مبلغاً صحيحاً أكبر من صفر.');
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'SELECT s.id, s.trainee_id, s.plan_name, s.paid_amount, s.remaining_debt, t.full_name
             FROM subscriptions s
             INNER JOIN trainees t ON t.id = s.trainee_id
             WHERE s.id = :sub_id AND s.trainee_id = :trainee_id AND s.section_id = :section_id AND t.section_id = :section_id
             LIMIT 1'
        );
        $stmt->execute(array(':sub_id' => $subId, ':trainee_id' => $tid, ':section_id' => $sec));
        $sub = $stmt->fetch();
        if (!$sub) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 404, 'message' => 'الاشتراك غير موجود في هذا القسم.');
        }

        $rem = round((float) $sub['remaining_debt'], 2);
        if ($rem <= 0) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 400, 'message' => 'لا توجد مديونية قائمة على هذا الاشتراك.');
        }
        if ($amount > $rem) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 400, 'message' => 'المبلغ المدفوع أكبر من المتبقي على هذا الاشتراك.');
        }

        $newPaid = round((float) $sub['paid_amount'] + $amount, 2);
        $newRem = round($rem - $amount, 2);

        $upd = $pdo->prepare(
            'UPDATE subscriptions SET paid_amount = :paid, remaining_debt = :rem WHERE id = :id AND section_id = :section_id'
        );
        $upd->execute(array(':paid' => $newPaid, ':rem' => $newRem, ':id' => $subId, ':section_id' => $sec));

        $pay = $pdo->prepare(
            'INSERT INTO payments (section_id, trainee_id, subscription_id, description, amount, source, notes, paid_at)
             VALUES (:section_id, :trainee_id, :subscription_id, :description, :amount, :source, :notes, :paid_at)'
        );
        $pay->execute(array(
            ':section_id' => $sec,
            ':trainee_id' => $tid,
            ':subscription_id' => $subId,
            ':description' => 'تحصيل مديونية — ' . $sub['full_name'] . ' (اشتراك ' . $sub['plan_name'] . ')',
            ':amount' => $amount,
            ':source' => 'debt_collection',
            ':notes' => $notes,
            ':paid_at' => $paidAt,
        ));
        $paymentId = (int) $pdo->lastInsertId();

        $pdo->commit();
        return array('ok' => true, 'status' => 201, 'paymentId' => $paymentId, 'remainingDebt' => $newRem);
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_acc_cancel_debt_logic(PDO $pdo, $sectionId, $subId, $reason = '')
{
    $sec = (int) $sectionId;
    $sid = (int) $subId;
    $cleanReason = trim((string) $reason) !== '' ? trim((string) $reason) : 'لم يُذكر سبب';

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'SELECT id, trainee_id, remaining_debt, cancelled_debt
             FROM subscriptions WHERE id = :id AND section_id = :section_id LIMIT 1'
        );
        $stmt->execute(array(':id' => $sid, ':section_id' => $sec));
        $sub = $stmt->fetch();
        if (!$sub) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 404, 'message' => 'الاشتراك غير موجود في هذا القسم.');
        }

        $rem = round((float) $sub['remaining_debt'], 2);
        if ($rem <= 0) {
            $pdo->rollBack();
            return array('ok' => false, 'status' => 400, 'message' => 'لا توجد مديونية قائمة لهذا الاشتراك.');
        }

        $newCancelled = round((float) $sub['cancelled_debt'] + $rem, 2);
        $upd = $pdo->prepare(
            'UPDATE subscriptions SET remaining_debt = 0, cancelled_debt = :cancelled WHERE id = :id AND section_id = :section_id'
        );
        $upd->execute(array(':cancelled' => $newCancelled, ':id' => $sid, ':section_id' => $sec));

        $ins = $pdo->prepare(
            'INSERT INTO debt_cancellations (section_id, trainee_id, subscription_id, amount, reason, cancelled_at)
             VALUES (:section_id, :trainee_id, :subscription_id, :amount, :reason, :cancelled_at)'
        );
        $ins->execute(array(
            ':section_id' => $sec,
            ':trainee_id' => (int) $sub['trainee_id'],
            ':subscription_id' => $sid,
            ':amount' => $rem,
            ':reason' => $cleanReason,
            ':cancelled_at' => date('Y-m-d'),
        ));

        $pdo->commit();
        return array('ok' => true, 'status' => 200, 'cancelledAmount' => $rem);
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function jg_handle_acc_overview()
{
    $sec = jg_require_auth_section_id();
    $res = jg_acc_overview_logic(
        jg_db(),
        $sec,
        isset($_GET['period']) ? $_GET['period'] : 'month',
        isset($_GET['from']) ? $_GET['from'] : '',
        isset($_GET['to']) ? $_GET['to'] : ''
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_acc_income()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_acc_add_income_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_acc_expense()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_acc_add_expense_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_acc_collect_debt()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $res = jg_acc_collect_debt_logic(jg_db(), $sec, jg_read_json());
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}

function jg_handle_acc_cancel_debt()
{
    $sec = jg_require_auth_section_id();
    jg_require_csrf();
    $body = jg_read_json();
    $res = jg_acc_cancel_debt_logic(
        jg_db(),
        $sec,
        isset($body['subscriptionId']) ? (int) $body['subscriptionId'] : 0,
        isset($body['reason']) ? $body['reason'] : ''
    );
    $status = $res['status'];
    unset($res['status']);
    jg_json_response($res, $status);
}
