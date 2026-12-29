(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Settings = JG.Modules.Settings || {};

  JG.Modules.Settings.View = {
    render: function (outlet, prices) {
      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">الإعدادات</h1>' +
            '<p class="page-subtitle">تحكم في أسعار الاشتراكات والخدمات داخل الجيم.</p>' +
          '</div>' +
          '<a href="#/trainees/new" class="btn btn-primary">تسجيل متدرب جديد</a>' +
        '</div>' +

        '<div class="alert alert-info">' +
          '<span>تعديل الأسعار بيطبق على الاشتراكات والتجديدات والخدمات الجديدة فقط، ومش بيأثر على الاشتراكات الحالية أو المديونيات المتبقية.</span>' +
        '</div>' +

        '<div id="st-success" class="alert alert-success" style="display:none"><span>تم حفظ الأسعار الجديدة بنجاح. هتتطبق على الاشتراكات والتجديدات الجديدة فقط.</span></div>' +
        '<div id="st-error" class="alert alert-error" style="display:none"><span></span></div>' +

        '<form id="settings-form" novalidate>' +
          '<div class="card section-gap">' +
            '<h2 class="card-title">أسعار الاشتراكات</h2>' +
            '<p class="stat-meta" style="margin-bottom:14px">الأسعار المعتمدة عند تسجيل متدرب جديد أو تجديد اشتراكه.</p>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label class="form-label" for="st-day">يوم ويوم (12 حصة / شهر) — جنيه</label>' +
                '<input id="st-day" type="number" class="form-input tabular-nums" value="' + prices.plan_day_by_day_price + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label class="form-label" for="st-daily">كل يوم (20 حصة / شهر) — جنيه</label>' +
                '<input id="st-daily" type="number" class="form-input tabular-nums" value="' + prices.plan_daily_price + '">' +
              '</div>' +
            '</div>' +
            '<div class="stat-meta">يتم احتساب أسعار وحصص باقات الاشتراك تلقائياً من السعر الشهري الأساسي: شهر كامل (100%) • ثلاثة أرباع شهر — 21 يوم (75%) • نصف شهر — 15 يوم (50%) • ربع شهر — 7 أيام (25%).</div>' +
          '</div>' +

          '<div class="card section-gap">' +
            '<h2 class="card-title">سعر الحصة المنفردة</h2>' +
            '<p class="stat-meta" style="margin-bottom:12px">السعر ده بيتطبق لما متدرب يشتري حصة واحدة منفردة.</p>' +
            '<div class="form-group" style="max-width:320px">' +
              '<label class="form-label" for="st-single">تذكرة حصة واحدة (جنيه)</label>' +
              '<input id="st-single" type="number" class="form-input tabular-nums" value="' + prices.single_session_price + '">' +
            '</div>' +
          '</div>' +

          '<div class="card section-gap">' +
            '<h2 class="card-title">أسعار الخدمات الإضافية</h2>' +
            '<p class="stat-meta" style="margin-bottom:14px">أسعار استخدام خدمات الاستشفاء والسبا داخل الجيم.</p>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label class="form-label" for="st-sauna">ساونا وبخار (جنيه)</label>' +
                '<input id="st-sauna" type="number" class="form-input tabular-nums" value="' + prices.sauna_steam_price + '">' +
              '</div>' +
              '<div class="form-group">' +
                '<label class="form-label" for="st-jacuzzi">جاكوزي (جنيه)</label>' +
                '<input id="st-jacuzzi" type="number" class="form-input tabular-nums" value="' + prices.jacuzzi_price + '">' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="actions-row">' +
            '<button type="submit" class="btn btn-primary">حفظ التعديلات</button>' +
          '</div>' +
        '</form>';
    }
  };
})(window);
