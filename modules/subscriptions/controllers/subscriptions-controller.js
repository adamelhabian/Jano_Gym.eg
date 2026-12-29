(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Subscriptions = JG.Modules.Subscriptions || {};

  JG.Modules.Subscriptions.Controller = {
    mountRenew: function (outlet, query) {
      var traineeId = query && query.traineeId ? Number(query.traineeId) : 0;
      var ctx = JG.Modules.Subscriptions.Service.getTraineeContext(traineeId);
      if (!ctx) {
        outlet.innerHTML = '<div class="card"><h2 class="card-title">المتدرب غير موجود</h2><a href="#/trainees" class="btn btn-primary">العودة للمتدربين</a></div>';
        return;
      }

      var state = {
        planKey: (ctx.previousSub && ctx.previousSub.planKey) ? ctx.previousSub.planKey : 'day_by_day',
        packageKey: 'full',
        startDate: JG.DB.today(),
        paidAmount: 0
      };

      function draw() {
        JG.Modules.Subscriptions.RenewView.render(outlet, ctx, state);

        var startEl = JG.Dom.qs('#rn-start', outlet);
        var paidEl = JG.Dom.qs('#rn-paid', outlet);
        var priceEl = JG.Dom.qs('#rn-price', outlet);
        var remEl = JG.Dom.qs('#rn-rem', outlet);

        JG.Dom.on(startEl, 'change', function () { state.startDate = startEl.value; draw(); });
        JG.Dom.on(paidEl, 'input', function () {
          state.paidAmount = paidEl.value;
          JG.Dom.setText(remEl, JG.Format.currency(Math.max(0, Number(priceEl.value) - Number(paidEl.value || 0))));
        });

        var planBtns = JG.Dom.qsa('[data-plan]', outlet);
        var i;
        for (i = 0; i < planBtns.length; i++) {
          (function (btn) {
            JG.Dom.on(btn, 'click', function () { state.planKey = btn.getAttribute('data-plan'); draw(); });
          })(planBtns[i]);
        }
        var pkgBtns = JG.Dom.qsa('[data-pkg]', outlet);
        for (i = 0; i < pkgBtns.length; i++) {
          (function (btn) {
            JG.Dom.on(btn, 'click', function () { state.packageKey = btn.getAttribute('data-pkg'); draw(); });
          })(pkgBtns[i]);
        }

        JG.Dom.on(JG.Dom.qs('#renew-form', outlet), 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var res = JG.Modules.Subscriptions.Service.renew({
            traineeId: traineeId,
            planKey: state.planKey,
            packageKey: state.packageKey,
            startDate: state.startDate,
            paidAmount: state.paidAmount
          });
          if (!res.ok) {
            var err = JG.Dom.qs('#rn-error', outlet);
            err.style.display = 'flex';
            JG.Dom.setText(err.querySelector('span'), res.error);
            return;
          }
          JG.Toast.success('تم تجديد الاشتراك بنجاح.');
          JG.Router.navigate('/attendance?traineeId=' + traineeId);
        });
      }

      draw();
    }
  };
})(window);
