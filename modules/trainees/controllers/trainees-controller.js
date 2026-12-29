(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  JG.Modules.Trainees.Controller = {
    mountList: function (outlet) {
      var rows = JG.Modules.Trainees.Service.listWithSummary();
      JG.Modules.Trainees.ListView.render(outlet, rows);
      var trs = JG.Dom.qsa('tr[data-trainee-id]', outlet);
      var i;
      for (i = 0; i < trs.length; i++) {
        (function (tr) {
          JG.Dom.on(tr, 'click', function () {
            JG.Router.navigate('/trainees/profile?id=' + tr.getAttribute('data-trainee-id'));
          });
        })(trs[i]);
      }
    },

    mountNew: function (outlet) {
      var state = { fullName: '', planKey: 'day_by_day', packageKey: 'full', startDate: JG.DB.today(), paidAmount: 0 };

      function draw() {
        JG.Modules.Trainees.FormViews.renderNew(outlet, state);

        var nameEl = JG.Dom.qs('#nt-name', outlet);
        var startEl = JG.Dom.qs('#nt-start', outlet);
        var paidEl = JG.Dom.qs('#nt-paid', outlet);
        var priceEl = JG.Dom.qs('#nt-price', outlet);
        var remEl = JG.Dom.qs('#nt-remaining', outlet);

        JG.Dom.on(nameEl, 'input', function () { state.fullName = nameEl.value; });
        JG.Dom.on(startEl, 'change', function () { state.startDate = startEl.value; draw(); });
        JG.Dom.on(paidEl, 'input', function () {
          state.paidAmount = paidEl.value;
          var rem = Math.max(0, Number(priceEl.value) - Number(paidEl.value || 0));
          JG.Dom.setText(remEl, JG.Format.currency(rem));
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

        JG.Dom.on(JG.Dom.qs('#new-trainee-form', outlet), 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var res = JG.Modules.Trainees.Service.registerNew({
            fullName: state.fullName,
            planKey: state.planKey,
            packageKey: state.packageKey,
            startDate: state.startDate,
            paidAmount: state.paidAmount
          });
          if (!res.ok) {
            var err = JG.Dom.qs('#nt-error', outlet);
            err.style.display = 'flex';
            JG.Dom.setText(err.querySelector('span'), res.error);
            return;
          }
          JG.Toast.success('تم تسجيل المتدرب بنجاح.');
          JG.Router.navigate('/trainees/profile?id=' + res.trainee.id);
        });
      }
      draw();
    },

    mountMigrate: function (outlet) {
      var state = { fullName: '', planKey: 'day_by_day', packageKey: 'full', startDate: JG.DB.today(), usedSessions: 0 };

      function draw() {
        JG.Modules.Trainees.FormViews.renderMigrate(outlet, state);

        var nameEl = JG.Dom.qs('#mg-name', outlet);
        var totalEl = JG.Dom.qs('#mg-total', outlet);
        var usedEl = JG.Dom.qs('#mg-used', outlet);
        var remEl = JG.Dom.qs('#mg-rem', outlet);

        JG.Dom.on(nameEl, 'input', function () { state.fullName = nameEl.value; });
        function updateRem() {
          state.totalSessions = Number(totalEl.value || 0);
          state.usedSessions = Number(usedEl.value || 0);
          JG.Dom.setText(remEl, Math.max(0, state.totalSessions - state.usedSessions) + ' حصة');
        }
        JG.Dom.on(totalEl, 'input', updateRem);
        JG.Dom.on(usedEl, 'input', updateRem);

        var planBtns = JG.Dom.qsa('[data-plan]', outlet);
        var i;
        for (i = 0; i < planBtns.length; i++) {
          (function (btn) {
            JG.Dom.on(btn, 'click', function () { state.planKey = btn.getAttribute('data-plan'); delete state.totalSessions; draw(); });
          })(planBtns[i]);
        }
        var pkgBtns = JG.Dom.qsa('[data-pkg]', outlet);
        for (i = 0; i < pkgBtns.length; i++) {
          (function (btn) {
            JG.Dom.on(btn, 'click', function () { state.packageKey = btn.getAttribute('data-pkg'); delete state.totalSessions; draw(); });
          })(pkgBtns[i]);
        }

        JG.Dom.on(JG.Dom.qs('#migrate-form', outlet), 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var res = JG.Modules.Trainees.Service.migrateExisting({
            fullName: nameEl.value,
            planKey: state.planKey,
            packageKey: state.packageKey,
            startDate: JG.Dom.qs('#mg-start', outlet).value,
            endDate: JG.Dom.qs('#mg-end', outlet).value,
            totalSessions: totalEl.value,
            usedSessions: usedEl.value
          });
          if (!res.ok) {
            var err = JG.Dom.qs('#mg-error', outlet);
            err.style.display = 'flex';
            JG.Dom.setText(err.querySelector('span'), res.error);
            return;
          }
          JG.Toast.success('تم نقل بيانات المتدرب بنجاح.');
          JG.Router.navigate('/trainees/profile?id=' + res.trainee.id);
        });
      }
      draw();
    },

    mountProfile: function (outlet, query) {
      var id = query && query.id ? Number(query.id) : 0;
      var activeTab = 'attendance';

      function draw() {
        var profile = JG.Modules.Trainees.Service.getProfile(id);
        if (!profile) {
          outlet.innerHTML = '<div class="card"><h2 class="card-title">المتدرب غير موجود</h2><a href="#/trainees" class="btn btn-primary">العودة لقائمة المتدربين</a></div>';
          return;
        }
        JG.Modules.Trainees.ProfileView.render(outlet, profile, activeTab);

        var tabs = JG.Dom.qsa('[data-tab]', outlet);
        var i;
        for (i = 0; i < tabs.length; i++) {
          (function (t) {
            JG.Dom.on(t, 'click', function () { activeTab = t.getAttribute('data-tab'); draw(); });
          })(tabs[i]);
        }

        var editBtn = JG.Dom.qs('#btn-edit-trainee', outlet);
        if (editBtn) {
          JG.Dom.on(editBtn, 'click', function () {
            JG.Modal.open({
              title: 'تعديل بيانات المتدرب',
              bodyHtml: '<div class="form-group"><label class="form-label">اسم المتدرب *</label><input id="modal-edit-name" class="form-input" value="' + JG.Dom.escapeHtml(profile.trainee.fullName) + '"></div>',
              confirmText: 'حفظ التعديلات',
              onConfirm: function () {
                var val = document.getElementById('modal-edit-name').value;
                var res = JG.Modules.Trainees.Service.updateBasicInfo(profile.trainee.id, val);
                if (res.ok) { JG.Toast.success('تم تحديث بيانات المتدرب.'); draw(); }
                else { JG.Toast.error(res.error); }
              }
            });
          });
        }

        var payBtn = JG.Dom.qs('#btn-add-payment', outlet);
        if (payBtn) {
          JG.Dom.on(payBtn, 'click', function () {
            var debtSubs = [];
            for (i = 0; i < profile.subscriptions.length; i++) {
              if (profile.subscriptions[i].remainingDebt > 0) {
                debtSubs.push(profile.subscriptions[i]);
              }
            }
            var optionsHtml = '';
            for (i = 0; i < debtSubs.length; i++) {
              optionsHtml += '<option value="' + debtSubs[i].id + '">#' + debtSubs[i].id + ' — ' + JG.Dom.escapeHtml(debtSubs[i].planName) + ' (متبقي ' + JG.Format.currency(debtSubs[i].remainingDebt) + ')</option>';
            }
            JG.Modal.open({
              title: 'تسجيل دفعة جديدة',
              bodyHtml:
                '<div class="form-group"><label class="form-label">الاشتراك المستهدف</label><select id="modal-pay-sub" class="form-select">' + optionsHtml + '</select></div>' +
                '<div class="form-group"><label class="form-label">المبلغ المستلم (جنيه)</label><input id="modal-pay-amount" type="number" class="form-input tabular-nums" value="' + (debtSubs[0] ? debtSubs[0].remainingDebt : 0) + '"></div>' +
                '<div class="form-group"><label class="form-label">ملاحظات (اختياري)</label><input id="modal-pay-notes" type="text" class="form-input"></div>',
              confirmText: 'تأكيد تسجيل الدفعة',
              onConfirm: function () {
                var res = JG.Modules.Trainees.Service.recordPayment(
                  profile.trainee.id,
                  document.getElementById('modal-pay-sub').value,
                  document.getElementById('modal-pay-amount').value,
                  document.getElementById('modal-pay-notes').value
                );
                if (res.ok) { JG.Toast.success('تم تسجيل الدفعة بنجاح.'); draw(); }
                else { JG.Toast.error(res.error); }
              }
            });
          });
        }
      }

      draw();
    }
  };
})(window);
