(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Accounts = JG.Modules.Accounts || {};

  function getDateRange(period, fromCustom, toCustom) {
    var today = JG.DB.today();
    if (period === 'today') {
      return { from: today, to: today };
    }
    if (period === 'week') {
      return { from: JG.DB.addDays(today, -6), to: today };
    }
    if (period === 'month') {
      return { from: today.slice(0, 7) + '-01', to: today };
    }
    if (period === 'year') {
      return { from: today.slice(0, 4) + '-01-01', to: today };
    }
    return { from: fromCustom || today.slice(0, 7) + '-01', to: toCustom || today };
  }

  JG.Modules.Accounts.Service = {
    getOverviewAsync: function (period, fromCustom, toCustom, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        var qs = '?period=' + encodeURIComponent(period || 'month') +
          '&from=' + encodeURIComponent(fromCustom || '') +
          '&to=' + encodeURIComponent(toCustom || '');
        JG.Http.get('/accounts' + qs, function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'تعذر تحميل الحسابات.' }, null);
            return;
          }
          cb(null, res);
        });
        return;
      }
      cb(null, JG.Modules.Accounts.Service.getOverview(period, fromCustom, toCustom));
    },

    addExpenseAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/accounts/expense', payload, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر تسجيل المصروف.' });
            return;
          }
          cb(null, { ok: true });
        });
        return;
      }
      cb(null, JG.Modules.Accounts.Service.addExpense(payload));
    },

    addIncomeAsync: function (payload, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/accounts/income', payload, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر تسجيل الوارد.' });
            return;
          }
          cb(null, { ok: true });
        });
        return;
      }
      cb(null, JG.Modules.Accounts.Service.addIncome(payload));
    },

    getDebtDetailAsync: function (subId, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/accounts?period=year', function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'تعذر تحميل تفاصيل المديونية.' }, null);
            return;
          }
          var debts = res.debts || [];
          var i;
          for (i = 0; i < debts.length; i++) {
            if (Number(debts[i].sub_id) === Number(subId)) {
              cb(null, {
                subscription: {
                  id: Number(debts[i].sub_id),
                  planName: debts[i].plan_name,
                  startDate: debts[i].start_date,
                  remainingDebt: Number(debts[i].remaining_debt)
                },
                trainee: {
                  id: Number(debts[i].trainee_id),
                  fullName: debts[i].full_name
                }
              });
              return;
            }
          }
          cb(null, null);
        });
        return;
      }
      cb(null, JG.Modules.Accounts.Service.getDebtDetail(subId));
    },

    cancelDebtAsync: function (subId, reason, cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.post('/accounts/cancel-debt', { subscriptionId: Number(subId), reason: reason }, function (err, res) {
          if (err || !res || !res.ok) {
            cb(null, { ok: false, error: (err && err.message) || 'تعذر إلغاء المديونية.' });
            return;
          }
          cb(null, { ok: true, cancelledAmount: res.cancelledAmount });
        });
        return;
      }
      cb(null, JG.Modules.Accounts.Service.cancelDebt(subId, reason));
    },

    getOverview: function (period, fromCustom, toCustom) {
      var range = getDateRange(period || 'month', fromCustom, toCustom);
      var payments = JG.DB.listBySection('payments');
      var expenses = JG.DB.listBySection('expenses');
      var subs = JG.DB.listBySection('subscriptions');
      var trainees = JG.DB.listBySection('trainees');
      var traineeMap = {};
      var i;
      var totalIncome = 0;
      var totalExpense = 0;
      var movements = [];

      for (i = 0; i < trainees.length; i++) {
        traineeMap[trainees[i].id] = trainees[i];
      }

      for (i = 0; i < payments.length; i++) {
        var p = payments[i];
        if (p.paidAt >= range.from && p.paidAt <= range.to) {
          totalIncome += Number(p.amount || 0);
          movements.push({ date: p.paidAt, description: p.description, type: 'وارد', amount: Number(p.amount || 0), isIncome: true });
        }
      }

      for (i = 0; i < expenses.length; i++) {
        var ex = expenses[i];
        if (ex.spentAt >= range.from && ex.spentAt <= range.to) {
          totalExpense += Number(ex.amount || 0);
          movements.push({ date: ex.spentAt, description: ex.title, type: 'مصروف', amount: Number(ex.amount || 0), isIncome: false });
        }
      }

      movements.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });

      var debts = [];
      var totalDebts = 0;
      for (i = 0; i < subs.length; i++) {
        if (Number(subs[i].remainingDebt) > 0) {
          var tr = traineeMap[subs[i].traineeId];
          totalDebts += Number(subs[i].remainingDebt);
          debts.push({
            subId: subs[i].id,
            traineeId: subs[i].traineeId,
            traineeName: tr ? tr.fullName : 'متدرب',
            description: 'اشتراك ' + subs[i].planName + ' — بدأ ' + subs[i].startDate,
            amount: Number(subs[i].remainingDebt)
          });
        }
      }

      return {
        range: range,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        net: Math.round((totalIncome - totalExpense) * 100) / 100,
        movements: movements,
        debts: debts,
        totalDebts: Math.round(totalDebts * 100) / 100,
        cancellations: JG.DB.listBySection('debtCancellations')
      };
    },

    addExpense: function (payload) {
      var title = String(payload.title || '').replace(/^\s+|\s+$/g, '');
      var amount = Number(payload.amount);
      if (!title) { return { ok: false, error: 'اسم المصروف مطلوب.' }; }
      if (isNaN(amount) || amount <= 0) { return { ok: false, error: 'أدخل مبلغاً صحيحاً أكبر من صفر.' }; }

      var db = JG.DB.getState();
      db.expenses.push({
        id: JG.DB.nextId('expense'),
        sectionId: JG.DB.sectionId(),
        title: title,
        details: String(payload.details || ''),
        amount: amount,
        spentAt: payload.date || JG.DB.today()
      });
      JG.DB.save();
      return { ok: true };
    },

    addIncome: function (payload) {
      var title = String(payload.title || '').replace(/^\s+|\s+$/g, '');
      var amount = Number(payload.amount);
      if (!title) { return { ok: false, error: 'اسم الوارد مطلوب.' }; }
      if (isNaN(amount) || amount <= 0) { return { ok: false, error: 'أدخل قيمة صحيحة أكبر من صفر.' }; }

      var db = JG.DB.getState();
      db.payments.push({
        id: JG.DB.nextId('payment'),
        sectionId: JG.DB.sectionId(),
        traineeId: null,
        subscriptionId: null,
        description: title,
        amount: amount,
        paidAt: payload.date || JG.DB.today(),
        source: 'manual',
        notes: String(payload.notes || '')
      });
      JG.DB.save();
      return { ok: true };
    },

    getDebtDetail: function (subId) {
      var subs = JG.DB.listBySection('subscriptions');
      var trainees = JG.DB.listBySection('trainees');
      var i;
      var sub = null;
      for (i = 0; i < subs.length; i++) {
        if (Number(subs[i].id) === Number(subId)) { sub = subs[i]; break; }
      }
      if (!sub) { return null; }
      var tr = null;
      for (i = 0; i < trainees.length; i++) {
        if (Number(trainees[i].id) === Number(sub.traineeId)) { tr = trainees[i]; break; }
      }
      return { subscription: sub, trainee: tr };
    },

    // Audit-safe debt cancellation: does NOT create income or expense entry
    cancelDebt: function (subId, reason) {
      var db = JG.DB.getState();
      var i;
      var sub = null;
      for (i = 0; i < db.subscriptions.length; i++) {
        if (Number(db.subscriptions[i].id) === Number(subId) && db.subscriptions[i].sectionId === JG.DB.sectionId()) {
          sub = db.subscriptions[i];
          break;
        }
      }
      if (!sub || Number(sub.remainingDebt) <= 0) {
        return { ok: false, error: 'لا توجد مديونية قائمة لهذا الاشتراك.' };
      }

      var cancelledAmount = Number(sub.remainingDebt);
      sub.cancelledDebt = Math.round((Number(sub.cancelledDebt || 0) + cancelledAmount) * 100) / 100;
      sub.remainingDebt = 0;

      db.debtCancellations.push({
        id: JG.DB.nextId('debtCancel'),
        sectionId: JG.DB.sectionId(),
        traineeId: sub.traineeId,
        subscriptionId: sub.id,
        amount: cancelledAmount,
        reason: String(reason || '').replace(/^\s+|\s+$/g, '') || 'لم يُذكر سبب',
        cancelledAt: JG.DB.today()
      });

      JG.DB.save();
      return { ok: true, cancelledAmount: cancelledAmount };
    }
  };
})(window);
