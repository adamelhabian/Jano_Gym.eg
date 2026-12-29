(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Dashboard = JG.Modules.Dashboard || {};

  JG.Modules.Dashboard.View = {
    render: function (outlet, data) {
      var esc = JG.Dom.escapeHtml;
      var recentHtml = '';
      var i;
      var row;

      if (!data.recentAttendance.length) {
        recentHtml = '<div class="empty-state">لا توجد عمليات حضور مسجلة بعد.</div>';
      } else {
        for (i = 0; i < data.recentAttendance.length; i++) {
          row = data.recentAttendance[i];
          recentHtml +=
            '<div class="list-row is-clickable" data-trainee-id="' + row.traineeId + '">' +
              '<strong>' + esc(row.name) + '</strong>' +
              '<span class="stat-meta tabular-nums">' + esc(row.time) + '</span>' +
            '</div>';
        }
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<div class="actions-row" style="gap:12px">' +
              '<h1 class="page-title" style="color:var(--color-deep-blue)">الرئيسية</h1>' +
              '<span class="badge" style="background:var(--color-surface-container);color:var(--color-on-surface-variant)">' + esc(data.today) + '</span>' +
            '</div>' +
            '<p class="page-subtitle">دي نظرة سريعة على شغل الجيم النهارده.</p>' +
          '</div>' +
          '<a href="#/trainees/new" class="btn btn-primary">' + JG.Icons.svg('userPlus') + '<span>تسجيل متدرب جديد</span></a>' +
        '</div>' +

        '<div class="grid-4 section-gap">' +
          '<div class="stat-card is-primary">' +
            '<div class="stat-card-head">' +
              '<div class="stat-label">حضور النهاردة</div>' +
              '<span class="stat-icon is-primary">' + JG.Icons.svg('check') + '</span>' +
            '</div>' +
            '<div class="stat-value tabular-nums">' + data.todayAttendance + '</div>' +
            '<div class="stat-meta">عملية تسجيل حضور مسجلة اليوم</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-card-head">' +
              '<div class="stat-label">إجمالي المتدربين النشطين</div>' +
              '<span class="stat-icon">' + JG.Icons.svg('users') + '</span>' +
            '</div>' +
            '<div class="stat-value tabular-nums">' + data.activeTrainees + '</div>' +
            '<div class="stat-meta">متدرب لديه اشتراك نشط حالياً</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-card-head">' +
              '<div class="stat-label">متدربين جدد الشهر ده</div>' +
              '<span class="stat-icon">' + JG.Icons.svg('userPlus') + '</span>' +
            '</div>' +
            '<div class="stat-value tabular-nums">' + data.newThisMonth + '</div>' +
            '<div class="stat-meta">متدرب جديد تم تسجيله خلال الشهر الحالي</div>' +
          '</div>' +
          '<div class="stat-card">' +
            '<div class="stat-card-head">' +
              '<div class="stat-label">اشتراكات بتنتهي النهاردة</div>' +
              '<span class="stat-icon is-warning">' + JG.Icons.svg('clock') + '</span>' +
            '</div>' +
            '<div class="stat-value tabular-nums">' + data.expiringToday + '</div>' +
            '<div class="stat-meta">اشتراك ينتهي تاريخه اليوم فقط</div>' +
          '</div>' +
        '</div>' +

        '<div class="card section-gap">' +
          '<h2 class="card-title" style="color:var(--color-deep-blue)">تبدأ بإيه؟</h2>' +
          '<div class="grid-2">' +
            '<div class="quick-action-card">' +
              '<div class="stat-card-head" style="margin-bottom:8px">' +
                '<div style="font-weight:700;font-size:16px;color:var(--color-deep-blue)">تسجيل الحضور</div>' +
                '<span class="stat-icon is-primary">' + JG.Icons.svg('check') + '</span>' +
              '</div>' +
              '<div class="stat-meta" style="margin-bottom:14px">سجل حضور متدرب</div>' +
              '<a href="#/attendance" class="btn btn-primary">فتح الصفحة</a>' +
            '</div>' +
            '<div class="quick-action-card">' +
              '<div class="stat-card-head" style="margin-bottom:8px">' +
                '<div style="font-weight:700;font-size:16px;color:var(--color-deep-blue)">تسجيل خدمة سريعة</div>' +
                '<span class="stat-icon">' + JG.Icons.svg('bolt') + '</span>' +
              '</div>' +
              '<div class="stat-meta" style="margin-bottom:14px">تتسجل تلقائياً في الحسابات كوارد فوري</div>' +
              '<div class="actions-row">' +
                '<a href="#/quick-services?type=single_session" class="btn btn-secondary">حصة منفردة (' + JG.Format.currency(data.settings.single_session_price) + ')</a>' +
                '<a href="#/quick-services?type=sauna_steam" class="btn btn-secondary">ساونا وبخار (' + JG.Format.currency(data.settings.sauna_steam_price) + ')</a>' +
                '<a href="#/quick-services?type=jacuzzi" class="btn btn-secondary">جاكوزي (' + JG.Format.currency(data.settings.jacuzzi_price) + ')</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<h2 class="card-title" style="margin:0;color:var(--color-deep-blue)">آخر الحضور</h2>' +
            '<a href="#/attendance" class="btn btn-ghost">عرض كل الحضور</a>' +
          '</div>' +
          recentHtml +
        '</div>';
    }
  };
})(window);
