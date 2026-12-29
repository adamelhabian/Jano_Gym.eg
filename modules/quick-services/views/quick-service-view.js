(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.QuickServices = JG.Modules.QuickServices || {};

  JG.Modules.QuickServices.View = {
    render: function (outlet, selectedType, defaultPrice) {
      var meta = JG.Modules.QuickServices.Service.META;
      var keys = ['single_session', 'sauna_steam', 'jacuzzi'];
      var currentMeta = meta[selectedType] || meta.single_session;
      var cardsHtml = '';
      var i;
      var item;

      for (i = 0; i < keys.length; i++) {
        item = meta[keys[i]];
        cardsHtml +=
          '<button type="button" class="choice-card' + (item.key === currentMeta.key ? ' is-selected' : '') + '" data-service-key="' + item.key + '">' +
            '<span class="choice-card-title">' + JG.Dom.escapeHtml(item.label) + '</span>' +
            '<span class="choice-card-sub">' + JG.Dom.escapeHtml(item.sub) + '</span>' +
          '</button>';
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">تسجيل خدمة سريعة</h1>' +
            '<p class="page-subtitle">تسجيل حصة منفردة أو ساونا وبخار أو جاكوزي وإضافتها مباشرة في الحسابات.</p>' +
          '</div>' +
          '<div class="actions-row">' +
            '<a href="#/dashboard" class="btn btn-secondary">العودة للرئيسية</a>' +
            '<a href="#/trainees/new" class="btn btn-primary">تسجيل متدرب جديد</a>' +
          '</div>' +
        '</div>' +

        '<div id="qs-success" class="alert alert-success" style="display:none">' +
          '<span>تم تسجيل الخدمة السريعة وإضافتها في الحسابات بنجاح.</span>' +
          '<div class="actions-row">' +
            '<a href="#/accounts" class="btn btn-secondary">عرض الحسابات</a>' +
            '<a href="#/dashboard" class="btn btn-primary">العودة للرئيسية</a>' +
          '</div>' +
        '</div>' +

        '<form id="qs-form" class="card" novalidate>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">' +
            '<div>' +
              '<h2 class="card-title" style="margin:0">بيانات الخدمة: ' + JG.Dom.escapeHtml(currentMeta.label) + '</h2>' +
              '<p class="stat-meta">عملية بيع منفصلة — تُسجل كوارد مباشر دون إنشاء اشتراك أو خصم من حصص اشتراك حالي.</p>' +
            '</div>' +
            '<span class="badge badge-info">خدمة سريعة</span>' +
          '</div>' +

          '<div id="qs-error" class="alert alert-error" style="display:none"><span></span></div>' +

          '<div class="form-group">' +
            '<label class="form-label">نوع الخدمة *</label>' +
            '<div class="choice-grid">' + cardsHtml + '</div>' +
          '</div>' +

          '<div class="form-group">' +
            '<label class="form-label" for="qs-name">اسم المتدرب ' + (currentMeta.requiresName ? '*' : '(اختياري)') + '</label>' +
            '<input id="qs-name" type="text" class="form-input" placeholder="' + (currentMeta.requiresName ? 'أدخل اسم المتدرب' : 'اختياري') + '">' +
          '</div>' +

          '<div class="grid-2">' +
            '<div class="form-group">' +
              '<label class="form-label" for="qs-amount">المبلغ (جنيه مصري) *</label>' +
              '<input id="qs-amount" type="number" class="form-input tabular-nums" value="' + defaultPrice + '">' +
              '<div class="stat-meta" style="margin-top:4px">يمكنك تعديل المبلغ يدوياً لهذه العملية عند الحاجة.</div>' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="qs-date">التاريخ *</label>' +
              '<input id="qs-date" type="date" class="form-input tabular-nums" value="' + JG.DB.today() + '">' +
            '</div>' +
          '</div>' +

          '<div class="actions-row" style="margin-top:16px">' +
            '<button type="submit" class="btn btn-primary">حفظ وتسجيل الخدمة</button>' +
            '<a href="#/dashboard" class="btn btn-secondary">إلغاء</a>' +
          '</div>' +
        '</form>';
    }
  };
})(window);
