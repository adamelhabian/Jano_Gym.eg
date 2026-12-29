<?php
/**
 * Jano Gym — Backend Accounts & Debt Phase 6 CLI Tests (PHP 7.4+ compatible)
 */

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'db.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'seed.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'helpers.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'trainees.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'subscriptions.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'routes' . DIRECTORY_SEPARATOR . 'accounts.php';

$passed = 0;
$failed = 0;

function assert_true($name, $cond)
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
        echo "PASS — {$name}\n";
    } else {
        $failed++;
        echo "FAIL — {$name}\n";
    }
}

$tmpDb = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'janogym_acc_test_' . getmypid() . '.sqlite';
if (is_file($tmpDb)) {
    unlink($tmpDb);
}

$pdo = jg_db($tmpDb);
jg_seed_database($pdo, 'MenPass!1', 'WomenPass!2');

$menSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='men'")->fetchColumn();
$womenSecId = (int) $pdo->query("SELECT id FROM sections WHERE slug='women'")->fetchColumn();

$tMen = jg_trainees_create_logic($pdo, $menSecId, array('fullName' => 'أحمد علي'))['trainee']['id'];
$tWomen = jg_trainees_create_logic($pdo, $womenSecId, array('fullName' => 'سارة حسن'))['trainee']['id'];

// Subscription with 150 EGP paid, 150 EGP debt
$subMen = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $tMen, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'paidAmount' => 150))['subscription']['id'];
$subWomen = jg_sub_create_logic($pdo, $womenSecId, array('traineeId' => $tWomen, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'paidAmount' => 0))['subscription']['id'];

// 1. Before debt collection: income = 150, expense = 0, net = 150, debts = 150
$ov0 = jg_acc_overview_logic($pdo, $menSecId, 'year');
assert_true('Initial overview excludes outstanding debt from income/net', $ov0['totalIncome'] === 150.0 && $ov0['totalExpense'] === 0.0 && $ov0['net'] === 150.0 && $ov0['totalDebts'] === 150.0);

// 2. Manual income & expense
$inc = jg_acc_add_income_logic($pdo, $menSecId, array('title' => 'مبيعات مياه', 'amount' => 50));
$exp = jg_acc_add_expense_logic($pdo, $menSecId, array('title' => 'نظافة', 'amount' => 40));
$ov1 = jg_acc_overview_logic($pdo, $menSecId, 'year');
assert_true('Manual income and expense update net correctly', $inc['ok'] && $exp['ok'] && $ov1['totalIncome'] === 200.0 && $ov1['totalExpense'] === 40.0 && $ov1['net'] === 160.0);

// 3. Debt collection validations
assert_true('Debt collection rejects 0, negative, and > remaining',
    !jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => 0))['ok'] &&
    !jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => -10))['ok'] &&
    !jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => 200))['ok']
);

// 4. Partial collection (100 of 150) then remaining (50)
$c1 = jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => 100));
$ov2 = jg_acc_overview_logic($pdo, $menSecId, 'year');
assert_true('Partial collection adds +100 income/net and leaves 50 debt', $c1['ok'] && $c1['remainingDebt'] === 50.0 && $ov2['totalIncome'] === 300.0 && $ov2['totalExpense'] === 40.0 && $ov2['net'] === 260.0 && $ov2['totalDebts'] === 50.0);

$c2 = jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => 50));
$ov3 = jg_acc_overview_logic($pdo, $menSecId, 'year');
assert_true('Second collection clears debt and prevents further collection', $c2['ok'] && $c2['remainingDebt'] === 0.0 && $ov3['totalDebts'] === 0.0 && !jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tMen, 'subscriptionId' => $subMen, 'amount' => 10))['ok']);

// 5. Cross-section isolation
assert_true('Men cannot collect or cancel Women debt',
    !jg_acc_collect_debt_logic($pdo, $menSecId, array('traineeId' => $tWomen, 'subscriptionId' => $subWomen, 'amount' => 50))['ok'] &&
    !jg_acc_cancel_debt_logic($pdo, $menSecId, $subWomen, 'غير مصرح')['ok']
);

// 6. Audit-only debt cancellation: no income/expense/net change
$subCancel = jg_sub_create_logic($pdo, $menSecId, array('traineeId' => $tMen, 'planKey' => 'day_by_day', 'packageKey' => 'full', 'paidAmount' => 0))['subscription']['id'];
$beforeCancel = jg_acc_overview_logic($pdo, $menSecId, 'year');
$cd = jg_acc_cancel_debt_logic($pdo, $menSecId, $subCancel, 'إعفاء إداري');
$afterCancel = jg_acc_overview_logic($pdo, $menSecId, 'year');
assert_true('Debt cancellation zeroes debt, logs audit, and preserves income/expense/net',
    $cd['ok'] && $afterCancel['totalIncome'] === $beforeCancel['totalIncome'] &&
    $afterCancel['totalExpense'] === $beforeCancel['totalExpense'] &&
    $afterCancel['net'] === $beforeCancel['net'] &&
    count($afterCancel['cancellations']) === 1
);

// Clean up temp DB
$pdo = null;
@unlink($tmpDb);
@unlink($tmpDb . '-wal');
@unlink($tmpDb . '-shm');

echo "\nSUMMARY: {$passed} passed / {$failed} failed\n";
exit($failed > 0 ? 1 : 0);
