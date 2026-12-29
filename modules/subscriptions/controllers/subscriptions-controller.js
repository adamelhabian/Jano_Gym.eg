(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Subscriptions = JG.Modules.Subscriptions || {};

  JG.Modules.Subscriptions.Controller = {
    mountRenew: function (outlet, query) {
      var traineeId = query && query.traineeId ? Number(query.traineeId) : 0;
      outlet.innerHTML = '<div class="card empty-state">جاري تحميل بيانات الاشتراك...</div>';

      JG.Modules.Subscriptions.Service.getTraineeContextAsync(traineeId, function (err, ctx) {
        if (err || !ctx) {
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

          var form = JG.Dom.qs('#renew-form', outlet);
          JG.Dom.on(form, 'submit', function (e) {
            if (e && e.preventDefault) { e.preventDefault(); }
            var btn = form.querySelector('button[type="submit"]');
            if (btn) { btn.disabled = true; }
            JG.Modules.Subscriptions.Service.renewAsync({
              traineeId: traineeId,
              planKey: state.planKey,
              packageKey: state.packageKey,
              startDate: state.startDate,
              paidAmount: state.paidAmount
            }, function (saveErr, res) {
              if (btn) { btn.disabled = false; }
              if (saveErr || !res || !res.ok) {
                var errEl = JG.Dom.qs('#rn-error', outlet);
                errEl.style.display = 'flex';
                JG.Dom.setText(errEl.querySelector('span'), (res && res.error) || (saveErr && saveErr.message) || 'تعذر تجديد الاشتراك.');
                return;
              }
              JG.Toast.success('تم تجديد الاشتراك بنجاح.');
              JG.Router.navigate('/attendance?traineeId=' + traineeId);
            });
          });
        }

        draw();
      });
    }
  };
})(window);
