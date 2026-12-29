(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Subscriptions = JG.Modules.Subscriptions || {};

  JG.Modules.Subscriptions.RenewView = {
    render: function (outlet, ctx, state) {
      var esc = JG.Dom.escapeHtml;
      var calc = JG.DB.computePackage(state.planKey, state.packageKey);
      var endDate = JG.DB.addDays(state.startDate, calc.days);
      var remaining = Math.max(0, calc.totalPrice - Number(state.paidAmount || 0));
      var prev = ctx.previousSub;

      var planHtml = '';
      var keys = ['day_by_day', 'daily'];
      var i;
      for (i = 0; i < keys.length; i++) {
        var p = JG.DB.PLAN_TYPES[keys[i]];
        planHtml += '<button type="button" class="choice-card' + (p.key === state.planKey ? ' is-selected' : '') + '" data-plan="' + p.key + '"><span class="choice-card-title">' + p.label + '</span><span class="choice-card-sub">الأساس الشهري: ' + p.baseSessions + ' حصة</span></button>';
      }

      var pkgHtml = '';
      var pkgKeys = ['full', 'three_quarter', 'half', 'quarter'];
      for (i = 0; i < pkgKeys.length; i++) {
        var k = JG.DB.PACKAGE_FACTORS[pkgKeys[i]];
        pkgHtml += '<button type="button" class="choice-card' + (k.key === state.packageKey ? ' is-selected' : '') + '" data-pkg="' + k.key + '"><span class="choice-card-title">' + k.label + '</span><span class="choice-card-sub">' + k.sub + '</span></button>';
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">تجديد الاشتراك</h1>' +
            '<p class="page-subtitle">إنشاء اشتراك جديد ومستقل للمتدرب مع الحفاظ على سجل الاشتراكات والمدفوعات السابقة.</p>' +
          '</div>' +
          '<a href="#/trainees/profile?id=' + ctx.trainee.id + '" class="btn btn-secondary">العودة لملف المتدرب</a>' +
        '</div>' +
        '<div class="card section-gap">' +
          '<h2 class="card-title">بيانات المتدرب</h2>' +
          '<div class="kv-grid">' +
            '<div><div class="kv-label">اسم المتدرب</div><div class="kv-value">' + esc(ctx.trainee.fullName) + '</div></div>' +
            '<div><div class="kv-label">الاشتراك السابق</div><div class="kv-value">' + (prev ? esc(prev.planName) : '—') + '</div></div>' +
            '<div><div class="kv-label">تاريخ انتهاء الاشتراك السابق</div><div class="kv-value tabular-nums">' + (prev ? esc(prev.endDate) : '—') + '</div></div>' +
            '<div><div class="kv-label">حالة الاشتراك السابق</div><div class="kv-value tabular-nums">' + (prev ? prev.usedSessions + ' من ' + prev.totalSessions + ' حصة' : '—') + '</div></div>' +
          '</div>' +
        '</div>' +
        '<form id="renew-form" class="card" novalidate>' +
          '<div id="rn-error" class="alert alert-error" style="display:none"><span></span></div>' +
          '<div class="form-group"><label class="form-label">نوع الاشتراك *</label><div class="choice-grid">' + planHtml + '</div></div>' +
          '<div class="form-group"><label class="form-label">مدة الاشتراك *</label><div class="choice-grid">' + pkgHtml + '</div></div>' +
          '<div class="grid-3">' +
            '<div class="form-group"><label class="form-label" for="rn-start">تاريخ بداية الاشتراك *</label><input id="rn-start" type="date" class="form-input tabular-nums" value="' + state.startDate + '"></div>' +
            '<div class="form-group"><label class="form-label">تاريخ نهاية الاشتراك</label><input type="date" class="form-input tabular-nums" value="' + endDate + '" readonly></div>' +
            '<div class="form-group"><label class="form-label">إجمالي الحصص</label><div class="form-input tabular-nums" style="display:flex;align-items:center;background:var(--color-surface-container-low)">' + calc.totalSessions + ' حصة</div></div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="form-group"><label class="form-label">سعر الاشتراك (جنيه)</label><input id="rn-price" type="number" class="form-input tabular-nums" value="' + calc.totalPrice + '" readonly></div>' +
            '<div class="form-group"><label class="form-label" for="rn-paid">المبلغ المدفوع الآن (جنيه)</label><input id="rn-paid" type="number" class="form-input tabular-nums" value="' + state.paidAmount + '"></div>' +
            '<div class="form-group"><label class="form-label">المبلغ المتبقي</label><div id="rn-rem" class="form-input tabular-nums" style="display:flex;align-items:center;font-weight:700;color:' + (remaining > 0 ? 'var(--color-error)' : 'var(--color-success)') + '">' + JG.Format.currency(remaining) + '</div></div>' +
          '</div>' +
          '<div class="alert alert-warning"><span>تنبيه: المبلغ المتبقي سيتم تسجيله كمديونية على المتدرب ولن يُحسب ضمن الواردات المستلمة.</span></div>' +
          '<div class="actions-row">' +
            '<button type="submit" class="btn btn-primary">تأكيد تجديد الاشتراك</button>' +
            '<a href="#/trainees/profile?id=' + ctx.trainee.id + '" class="btn btn-secondary">إلغاء</a>' +
          '</div>' +
        '</form>';
    }
  };
})(window);
