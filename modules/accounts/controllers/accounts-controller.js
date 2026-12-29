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

      function draw() {
        var data = JG.Modules.Accounts.Service.getOverview(period, fromCustom, toCustom);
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
      }
      draw();
    },

    mountNewExpense: function (outlet) {
      JG.Modules.Accounts.Views.renderNewExpense(outlet);
      JG.Dom.on(JG.Dom.qs('#exp-form', outlet), 'submit', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        var res = JG.Modules.Accounts.Service.addExpense({
          title: JG.Dom.qs('#exp-title', outlet).value,
          details: JG.Dom.qs('#exp-details', outlet).value,
          amount: JG.Dom.qs('#exp-amount', outlet).value,
          date: JG.Dom.qs('#exp-date', outlet).value
        });
        if (!res.ok) {
          var err = JG.Dom.qs('#exp-error', outlet);
          err.style.display = 'flex';
          JG.Dom.setText(err.querySelector('span'), res.error);
          return;
        }
        JG.Toast.success('تم تسجيل المصروف بنجاح.');
        JG.Router.navigate('/accounts');
      });
    },

    mountNewIncome: function (outlet) {
      JG.Modules.Accounts.Views.renderNewIncome(outlet);
      JG.Dom.on(JG.Dom.qs('#inc-form', outlet), 'submit', function (e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        var res = JG.Modules.Accounts.Service.addIncome({
          title: JG.Dom.qs('#inc-title', outlet).value,
          amount: JG.Dom.qs('#inc-amount', outlet).value,
          date: JG.Dom.qs('#inc-date', outlet).value,
          notes: JG.Dom.qs('#inc-notes', outlet).value
        });
        if (!res.ok) {
          var err = JG.Dom.qs('#inc-error', outlet);
          err.style.display = 'flex';
          JG.Dom.setText(err.querySelector('span'), res.error);
          return;
        }
        JG.Toast.success('تم تسجيل الوارد اليدوي بنجاح.');
        JG.Router.navigate('/accounts');
      });
    },

    mountCancelDebt: function (outlet, query) {
      var subId = query && query.subId ? Number(query.subId) : 0;
      var detail = JG.Modules.Accounts.Service.getDebtDetail(subId);
      if (!detail || detail.subscription.remainingDebt <= 0) {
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
            var res = JG.Modules.Accounts.Service.cancelDebt(subId, reason);
            if (res.ok) {
              JG.Toast.success('تم إلغاء المديونية وتوثيق سجل التدقيق بنجاح.');
              JG.Router.navigate('/accounts');
            } else {
              JG.Toast.error(res.error);
            }
          }
        });
      });
    }
  };
})(window);
