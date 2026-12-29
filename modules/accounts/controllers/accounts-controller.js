(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Accounts = JG.Modules.Accounts || {};

  JG.Modules.Accounts.Controller = {
    mountMain: function (outlet) {
      var period = 'month';
      var fromCustom = '';
      var toCustom = '';
      var seq = 0;

      function draw() {
        var mySeq = ++seq;
        outlet.innerHTML = '<div class="card empty-state">جاري تحميل الحسابات...</div>';
        JG.Modules.Accounts.Service.getOverviewAsync(period, fromCustom, toCustom, function (err, data) {
          if (mySeq !== seq) { return; }
          if (err || !data) {
            outlet.innerHTML = '<div class="alert alert-error"><span>' + JG.Dom.escapeHtml((err && err.message) || 'تعذر تحميل الحسابات.') + '</span></div>';
            return;
          }
          JG.Modules.Accounts.Views.renderMain(outlet, data, period);

          var pills = JG.Dom.qsa('[data-period]', outlet);
          var i;
          for (i = 0; i < pills.length; i++) {
            (function (p) {
              JG.Dom.on(p, 'click', function () {
                period = p.getAttribute('data-period');
                draw();
              });
            })(pills[i]);
          }

          var applyBtn = JG.Dom.qs('#acc-apply-range', outlet);
          if (applyBtn) {
            JG.Dom.on(applyBtn, 'click', function () {
              fromCustom = JG.Dom.qs('#acc-from', outlet).value;
              toCustom = JG.Dom.qs('#acc-to', outlet).value;
              draw();
            });
          }
        });
      }
      draw();
    },

    mountNewExpense: function (outlet) {
      JG.Modules.Accounts.Views.renderNewExpense(outlet);
      var form = JG.Dom.qs('#exp-form', outlet);
      JG.Dom.on(form, 'submit', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        var btn = form.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; }
        JG.Modules.Accounts.Service.addExpenseAsync({
          title: JG.Dom.qs('#exp-title', outlet).value,
          details: JG.Dom.qs('#exp-details', outlet).value,
          amount: JG.Dom.qs('#exp-amount', outlet).value,
          date: JG.Dom.qs('#exp-date', outlet).value
        }, function (err, res) {
          if (btn) { btn.disabled = false; }
          if (err || !res || !res.ok) {
            var errEl = JG.Dom.qs('#exp-error', outlet);
            errEl.style.display = 'flex';
            JG.Dom.setText(errEl.querySelector('span'), (res && res.error) || (err && err.message) || 'تعذر حفظ المصروف.');
            return;
          }
          JG.Toast.success('تم تسجيل المصروف بنجاح.');
          JG.Router.navigate('/accounts');
        });
      });
    },

    mountNewIncome: function (outlet) {
      JG.Modules.Accounts.Views.renderNewIncome(outlet);
      var form = JG.Dom.qs('#inc-form', outlet);
      JG.Dom.on(form, 'submit', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        var btn = form.querySelector('button[type="submit"]');
        if (btn) { btn.disabled = true; }
        JG.Modules.Accounts.Service.addIncomeAsync({
          title: JG.Dom.qs('#inc-title', outlet).value,
          amount: JG.Dom.qs('#inc-amount', outlet).value,
          date: JG.Dom.qs('#inc-date', outlet).value,
          notes: JG.Dom.qs('#inc-notes', outlet).value
        }, function (err, res) {
          if (btn) { btn.disabled = false; }
          if (err || !res || !res.ok) {
            var errEl = JG.Dom.qs('#inc-error', outlet);
            errEl.style.display = 'flex';
            JG.Dom.setText(errEl.querySelector('span'), (res && res.error) || (err && err.message) || 'تعذر حفظ الوارد.');
            return;
          }
          JG.Toast.success('تم تسجيل الوارد اليدوي بنجاح.');
          JG.Router.navigate('/accounts');
        });
      });
    },

    mountCancelDebt: function (outlet, query) {
      var subId = query && query.subId ? Number(query.subId) : 0;
      outlet.innerHTML = '<div class="card empty-state">جاري تحميل تفاصيل المديونية...</div>';
      JG.Modules.Accounts.Service.getDebtDetailAsync(subId, function (err, detail) {
        if (err || !detail || detail.subscription.remainingDebt <= 0) {
          outlet.innerHTML = '<div class="card"><h2 class="card-title">لا توجد مديونية قائمة</h2><a href="#/accounts" class="btn btn-primary">العودة للحسابات</a></div>';
          return;
        }
        JG.Modules.Accounts.Views.renderCancelDebt(outlet, detail);

        JG.Dom.on(JG.Dom.qs('#cd-confirm', outlet), 'click', function () {
          var reason = JG.Dom.qs('#cd-reason', outlet).value;
          var name = detail.trainee ? detail.trainee.fullName : 'متدرب';
          JG.Modal.open({
            title: 'تأكيد نهائي لإلغاء المديونية',
            message: 'هل أنت متأكد من إلغاء مديونية ' + name + ' بقيمة ' + JG.Format.currency(detail.subscription.remainingDebt) + '؟ سيتم حفظ سجل تدقيق وتصفير الرصيد المتبقي.',
            confirmText: 'اعتماد الإلغاء النهائي',
            danger: true,
            onConfirm: function () {
              JG.Modules.Accounts.Service.cancelDebtAsync(subId, reason, function (cErr, res) {
                if (!cErr && res && res.ok) {
                  JG.Toast.success('تم إلغاء المديونية وتوثيق سجل التدقيق بنجاح.');
                  JG.Router.navigate('/accounts');
                } else {
                  JG.Toast.error((res && res.error) || (cErr && cErr.message) || 'تعذر إلغاء المديونية.');
                }
              });
            }
          });
        });
      });
    }
  };
})(window);
