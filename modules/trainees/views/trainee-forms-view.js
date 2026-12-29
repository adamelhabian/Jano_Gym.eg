(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  function planCards(selectedPlan) {
    var html = '';
    var keys = ['day_by_day', 'daily'];
    var i;
    var p;
    for (i = 0; i < keys.length; i++) {
      p = JG.DB.PLAN_TYPES[keys[i]];
      html +=
        '<button type="button" class="choice-card' + (p.key === selectedPlan ? ' is-selected' : '') + '" data-plan="' + p.key + '">' +
          '<span class="choice-card-title">' + p.label + '</span>' +
          '<span class="choice-card-sub">الأساس الشهري: ' + p.baseSessions + ' حصة</span>' +
        '</button>';
    }
    return html;
  }

  function pkgCards(selectedPkg) {
    var html = '';
    var keys = ['full', 'three_quarter', 'half', 'quarter'];
    var i;
    var k;
    for (i = 0; i < keys.length; i++) {
      k = JG.DB.PACKAGE_FACTORS[keys[i]];
      html +=
        '<button type="button" class="choice-card' + (k.key === selectedPkg ? ' is-selected' : '') + '" data-pkg="' + k.key + '">' +
          '<span class="choice-card-title">' + k.label + '</span>' +
          '<span class="choice-card-sub">' + k.sub + '</span>' +
        '</button>';
    }
    return html;
  }

  JG.Modules.Trainees.FormViews = {
    renderNew: function (outlet, state) {
      var calc = JG.DB.computePackage(state.planKey, state.packageKey);
      var endDate = JG.DB.addDays(state.startDate, calc.days);
      var remaining = Math.max(0, calc.totalPrice - Number(state.paidAmount || 0));

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">تسجيل متدرب جديد</h1>' +
            '<p class="page-subtitle">أضف متدرب جديد وأنشئ أول اشتراك له في الجيم.</p>' +
          '</div>' +
        '</div>' +
        '<div class="tabs-bar">' +
          '<button type="button" class="tab-btn is-active">متدرب جديد</button>' +
          '<a href="#/trainees/migrate" class="tab-btn">متدرب حالي – نقل بيانات</a>' +
        '</div>' +
        '<form id="new-trainee-form" class="card" novalidate>' +
          '<div id="nt-error" class="alert alert-error" style="display:none"><span></span></div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="nt-name">اسم المتدرب *</label>' +
            '<input id="nt-name" type="text" class="form-input" placeholder="مطلوب اسم المتدرب فقط لإنشاء ملفه" value="' + JG.Dom.escapeHtml(state.fullName || '') + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label">نوع الاشتراك *</label>' +
            '<div class="choice-grid">' + planCards(state.planKey) + '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label">مدة الاشتراك *</label>' +
            '<div class="choice-grid">' + pkgCards(state.packageKey) + '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="form-group"><label class="form-label" for="nt-start">تاريخ بداية الاشتراك *</label><input id="nt-start" type="date" class="form-input tabular-nums" value="' + state.startDate + '"></div>' +
            '<div class="form-group"><label class="form-label">تاريخ نهاية الاشتراك</label><input id="nt-end" type="date" class="form-input tabular-nums" value="' + endDate + '" readonly></div>' +
            '<div class="form-group"><label class="form-label">إجمالي الحصص</label><div class="form-input tabular-nums" style="display:flex;align-items:center;background:var(--color-surface-container-low)">' + calc.totalSessions + ' حصة</div></div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="form-group"><label class="form-label">سعر الاشتراك (جنيه)</label><input id="nt-price" type="number" class="form-input tabular-nums" value="' + calc.totalPrice + '" readonly></div>' +
            '<div class="form-group"><label class="form-label" for="nt-paid">المبلغ المدفوع (جنيه)</label><input id="nt-paid" type="number" class="form-input tabular-nums" value="' + state.paidAmount + '"></div>' +
            '<div class="form-group"><label class="form-label">المبلغ المتبقي</label><div id="nt-remaining" class="form-input tabular-nums" style="display:flex;align-items:center;font-weight:700;color:' + (remaining > 0 ? 'var(--color-error)' : 'var(--color-success)') + '">' + JG.Format.currency(remaining) + '</div></div>' +
          '</div>' +
          '<div class="actions-row" style="margin-top:16px">' +
            '<button type="submit" class="btn btn-primary">تسجيل المتدرب</button>' +
            '<a href="#/trainees" class="btn btn-secondary">إلغاء</a>' +
          '</div>' +
        '</form>';
    },

    renderMigrate: function (outlet, state) {
      var calc = JG.DB.computePackage(state.planKey, state.packageKey);
      var totalS = state.totalSessions !== undefined ? state.totalSessions : calc.totalSessions;
      var usedS = state.usedSessions || 0;
      var endDate = state.endDate || JG.DB.addDays(state.startDate, calc.days);

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">نقل بيانات متدرب حالي</h1>' +
            '<p class="page-subtitle">نقل بيانات متدرب حالي واشتراكه القائم إلى النظام دون تسجيل دفعة مالية.</p>' +
          '</div>' +
        '</div>' +
        '<div class="tabs-bar">' +
          '<a href="#/trainees/new" class="tab-btn">متدرب جديد</a>' +
          '<button type="button" class="tab-btn is-active">متدرب حالي – نقل بيانات</button>' +
        '</div>' +
        '<div class="alert alert-info"><span>يُسجل الاشتراك كبيانات منقولة فقط بدون أي دفعة مالية أو حركة إيراد أو سجل حضور سابق.</span><span class="badge badge-info">منقول من السجلات الورقية</span></div>' +
        '<form id="migrate-form" class="card" novalidate>' +
          '<div id="mg-error" class="alert alert-error" style="display:none"><span></span></div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="mg-name">اسم المتدرب *</label>' +
            '<input id="mg-name" type="text" class="form-input" placeholder="أدخل اسم المتدرب كما هو مسجل في الدفتر" value="' + JG.Dom.escapeHtml(state.fullName || '') + '">' +
          '</div>' +
          '<div class="form-group"><label class="form-label">نوع الاشتراك *</label><div class="choice-grid">' + planCards(state.planKey) + '</div></div>' +
          '<div class="form-group"><label class="form-label">مدة الاشتراك *</label><div class="choice-grid">' + pkgCards(state.packageKey) + '</div></div>' +
          '<div class="grid-2">' +
            '<div class="form-group"><label class="form-label" for="mg-start">تاريخ بداية الاشتراك *</label><input id="mg-start" type="date" class="form-input tabular-nums" value="' + state.startDate + '"></div>' +
            '<div class="form-group"><label class="form-label" for="mg-end">تاريخ نهاية الاشتراك *</label><input id="mg-end" type="date" class="form-input tabular-nums" value="' + endDate + '"></div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="form-group"><label class="form-label" for="mg-total">إجمالي الحصص *</label><input id="mg-total" type="number" class="form-input tabular-nums" value="' + totalS + '"></div>' +
            '<div class="form-group"><label class="form-label" for="mg-used">الحصص المحضورة</label><input id="mg-used" type="number" class="form-input tabular-nums" value="' + usedS + '"></div>' +
            '<div class="form-group"><label class="form-label">الحصص المتبقية</label><div id="mg-rem" class="form-input tabular-nums" style="display:flex;align-items:center;background:var(--color-surface-container-low)">' + Math.max(0, totalS - usedS) + ' حصة</div></div>' +
          '</div>' +
          '<div class="actions-row" style="margin-top:16px">' +
            '<button type="submit" class="btn btn-primary">حفظ ونقل البيانات</button>' +
            '<a href="#/trainees" class="btn btn-secondary">إلغاء</a>' +
          '</div>' +
        '</form>';
    }
  };
})(window);
