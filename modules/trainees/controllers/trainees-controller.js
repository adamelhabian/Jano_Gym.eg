(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  JG.Modules.Trainees.Controller = {
    mountList: function (outlet) {
      var allRows = [];
      var searchQuery = '';
      var seq = 0;

      function draw() {
        var q = String(searchQuery || '').replace(/^\s+|\s+$/g, '').toLowerCase();
        var filtered = [];
        var i;
        for (i = 0; i < allRows.length; i++) {
          if (!q || allRows[i].trainee.fullName.toLowerCase().indexOf(q) !== -1) {
            filtered.push(allRows[i]);
          }
        }
        JG.Modules.Trainees.ListView.render(outlet, filtered, searchQuery);

        var input = JG.Dom.qs('#tr-search', outlet);
        var clearBtn = JG.Dom.qs('#tr-clear', outlet);
        if (input) {
          JG.Dom.on(input, 'input', function () {
            searchQuery = input.value;
            draw();
            var next = JG.Dom.qs('#tr-search', outlet);
            if (next) {
              next.focus();
              var len = next.value.length;
              if (next.setSelectionRange) {
                next.setSelectionRange(len, len);
              }
            }
          });
        }
        if (clearBtn) {
          JG.Dom.on(clearBtn, 'click', function () {
            searchQuery = '';
            draw();
          });
        }

        var trs = JG.Dom.qsa('tr[data-trainee-id]', outlet);
        for (i = 0; i < trs.length; i++) {
          (function (tr) {
            JG.Dom.on(tr, 'click', function () {
              JG.Router.navigate('/trainees/profile?id=' + tr.getAttribute('data-trainee-id'));
            });
          })(trs[i]);
        }
      }

      var mySeq = ++seq;
      outlet.innerHTML = '<div class="card empty-state">جاري تحميل قائمة المتدربين...</div>';
      JG.Modules.Trainees.Service.listWithSummaryAsync(function (err, rows) {
        if (mySeq !== seq) { return; }
        if (err) {
          outlet.innerHTML = '<div class="alert alert-error"><span>' + JG.Dom.escapeHtml(err.message || 'تعذر تحميل المتدربين.') + '</span></div>';
          return;
        }
        allRows = rows || [];
        draw();
      });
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

        var form = JG.Dom.qs('#new-trainee-form', outlet);
        JG.Dom.on(form, 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var btn = form.querySelector('button[type="submit"]');
          if (btn) { btn.disabled = true; }
          JG.Modules.Trainees.Service.registerNewAsync({
            fullName: state.fullName,
            planKey: state.planKey,
            packageKey: state.packageKey,
            startDate: state.startDate,
            paidAmount: state.paidAmount
          }, function (saveErr, res) {
            if (btn) { btn.disabled = false; }
            if (saveErr || !res || !res.ok) {
              var err = JG.Dom.qs('#nt-error', outlet);
              err.style.display = 'flex';
              JG.Dom.setText(err.querySelector('span'), (res && res.error) || (saveErr && saveErr.message) || 'تعذر تسجيل المتدرب.');
              return;
            }
            JG.Toast.success('تم تسجيل المتدرب بنجاح.');
            JG.Router.navigate('/trainees/profile?id=' + res.trainee.id);
          });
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

        var mForm = JG.Dom.qs('#migrate-form', outlet);
        JG.Dom.on(mForm, 'submit', function (e) {
          if (e && e.preventDefault) { e.preventDefault(); }
          var btn = mForm.querySelector('button[type="submit"]');
          if (btn) { btn.disabled = true; }
          JG.Modules.Trainees.Service.migrateExistingAsync({
            fullName: nameEl.value,
            planKey: state.planKey,
            packageKey: state.packageKey,
            startDate: JG.Dom.qs('#mg-start', outlet).value,
            endDate: JG.Dom.qs('#mg-end', outlet).value,
            totalSessions: totalEl.value,
            usedSessions: usedEl.value
          }, function (saveErr, res) {
            if (btn) { btn.disabled = false; }
            if (saveErr || !res || !res.ok) {
              var err = JG.Dom.qs('#mg-error', outlet);
              err.style.display = 'flex';
              JG.Dom.setText(err.querySelector('span'), (res && res.error) || (saveErr && saveErr.message) || 'تعذر نقل البيانات.');
              return;
            }
            JG.Toast.success('تم نقل بيانات المتدرب بنجاح.');
            JG.Router.navigate('/trainees/profile?id=' + res.trainee.id);
          });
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

        var payBtn = JG.Dom.qs('#btn-collect-debt', outlet);
        if (payBtn) {
          JG.Dom.on(payBtn, 'click', function () {
            var debtSubs = JG.DB.getTraineeDebtSubscriptions(profile.trainee.id);
            if (!debtSubs.length) {
              JG.Toast.info('لا توجد مديونية قائمة حالياً.');
              return;
            }
            var optionsHtml = '';
            for (i = 0; i < debtSubs.length; i++) {
              optionsHtml += '<option value="' + debtSubs[i].id + '">#' + debtSubs[i].id + ' — ' + JG.Dom.escapeHtml(debtSubs[i].planName) + ' (' + JG.Dom.escapeHtml(debtSubs[i].startDate) + ') — متبقي ' + JG.Format.currency(debtSubs[i].remainingDebt) + '</option>';
            }
            var first = debtSubs[0];
            JG.Modal.open({
              title: 'تحصيل مديونية',
              bodyHtml:
                '<div id="modal-pay-error" class="alert alert-error" style="display:none"><span></span></div>' +
                '<div class="kv-grid" style="margin-bottom:14px;padding:12px;background:var(--color-surface-container-low);border-radius:8px">' +
                  '<div><div class="kv-label">اسم المتدرب</div><div class="kv-value">' + JG.Dom.escapeHtml(profile.trainee.fullName) + '</div></div>' +
                  '<div><div class="kv-label">أصل قيمة الاشتراك</div><div id="modal-debt-orig" class="kv-value tabular-nums">' + JG.Format.currency(first.totalPrice) + '</div></div>' +
                  '<div><div class="kv-label">المدفوع سابقاً</div><div id="modal-debt-paid" class="kv-value tabular-nums" style="color:var(--color-success)">' + JG.Format.currency(first.paidAmount) + '</div></div>' +
                  '<div><div class="kv-label">المديونية الحالية</div><div id="modal-debt-curr" class="kv-value tabular-nums" style="color:var(--color-error)">' + JG.Format.currency(first.remainingDebt) + '</div></div>' +
                '</div>' +
                '<div class="form-group"><label class="form-label" for="modal-pay-sub">الاشتراك / المديونية</label><select id="modal-pay-sub" class="form-select">' + optionsHtml + '</select></div>' +
                '<div class="form-group"><label class="form-label" for="modal-pay-amount">المبلغ المراد تحصيله (جنيه) *</label><input id="modal-pay-amount" type="number" class="form-input tabular-nums" value="' + first.remainingDebt + '"></div>' +
                '<div class="form-group"><div class="kv-label">المتبقي بعد التحصيل</div><div id="modal-debt-after" class="kv-value tabular-nums">0 جنيه</div></div>' +
                '<div class="form-group" style="margin-bottom:0"><label class="form-label" for="modal-pay-notes">ملاحظات (اختياري)</label><input id="modal-pay-notes" type="text" class="form-input"></div>',
              confirmText: 'تأكيد التحصيل',
              onConfirm: function () {
                var res = JG.Modules.Trainees.Service.recordPayment(
                  profile.trainee.id,
                  document.getElementById('modal-pay-sub').value,
                  document.getElementById('modal-pay-amount').value,
                  document.getElementById('modal-pay-notes').value
                );
                if (!res.ok) {
                  var errEl = document.getElementById('modal-pay-error');
                  if (errEl) {
                    errEl.style.display = 'flex';
                    JG.Dom.setText(errEl.querySelector('span'), res.error);
                  }
                  return false;
                }
                JG.Toast.success('تم تحصيل المديونية بنجاح.');
                draw();
                return true;
              }
            });

            var subSel = document.getElementById('modal-pay-sub');
            var amtInp = document.getElementById('modal-pay-amount');
            function findSub(subId) {
              var k;
              for (k = 0; k < debtSubs.length; k++) {
                if (Number(debtSubs[k].id) === Number(subId)) { return debtSubs[k]; }
              }
              return debtSubs[0];
            }
            function syncDebtPreview() {
              var s = findSub(subSel.value);
              var val = Number(amtInp.value || 0);
              var after = Math.max(0, Math.round((Number(s.remainingDebt) - val) * 100) / 100);
              JG.Dom.setText(document.getElementById('modal-debt-orig'), JG.Format.currency(s.totalPrice));
              JG.Dom.setText(document.getElementById('modal-debt-paid'), JG.Format.currency(s.paidAmount));
              JG.Dom.setText(document.getElementById('modal-debt-curr'), JG.Format.currency(s.remainingDebt));
              JG.Dom.setText(document.getElementById('modal-debt-after'), JG.Format.currency(after));
            }
            JG.Dom.on(subSel, 'change', function () {
              var s = findSub(subSel.value);
              amtInp.value = s.remainingDebt;
              syncDebtPreview();
            });
            JG.Dom.on(amtInp, 'input', syncDebtPreview);
          });
        }
      }

      draw();
    }
  };
})(window);
