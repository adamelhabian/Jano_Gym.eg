(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  JG.Modules.Trainees.ListView = {
    render: function (outlet, rows, searchQuery) {
      var esc = JG.Dom.escapeHtml;
      var body = '';
      var i;
      var r;
      var sub;
      var badgeCls;
      var badgeLbl;

      if (!rows.length) {
        body = '<tr><td colspan="7" class="empty-state">' + (searchQuery ? 'لا توجد نتائج مطابقة للاسم.' : 'لا يوجد متدربون مسجلون حالياً.') + '</td></tr>';
      } else {
        for (i = 0; i < rows.length; i++) {
          r = rows[i];
          sub = r.subscription;
          badgeCls = r.status === 'active' ? 'badge-success' : (r.status === 'expired_sessions' ? 'badge-warning' : 'badge-error');
          badgeLbl = r.status === 'active' ? 'ساري' : (r.status === 'expired_sessions' ? 'منتهي • حصص متبقية' : 'منتهي • 0 حصة');
          body +=
            '<tr class="is-clickable" data-trainee-id="' + r.trainee.id + '">' +
              '<td><strong>' + esc(r.trainee.fullName) + '</strong></td>' +
              '<td>' + (sub ? esc(sub.planName + ' (' + sub.packageName + ')') : '—') + '</td>' +
              '<td class="tabular-nums">' + (sub ? sub.usedSessions : 0) + '</td>' +
              '<td class="tabular-nums">' + r.remainingSessions + '</td>' +
              '<td class="tabular-nums">' + (r.totalDebt > 0 ? '<span style="color:var(--color-error);font-weight:600">' + JG.Format.currency(r.totalDebt) + '</span>' : '0 جنيه') + '</td>' +
              '<td class="tabular-nums">' + esc(r.lastAttendance) + '</td>' +
              '<td><span class="badge ' + badgeCls + '">' + badgeLbl + '</span></td>' +
            '</tr>';
        }
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">المتدربين</h1>' +
            '<p class="page-subtitle">تابع بيانات المتدربين واشتراكاتهم بسهولة. اضغط على أي متدرب لعرض ملفه الكامل.</p>' +
          '</div>' +
          '<a href="#/trainees/new" class="btn btn-primary">تسجيل متدرب جديد</a>' +
        '</div>' +
        '<div class="card card-compact section-gap">' +
          '<div class="actions-row">' +
            '<input id="tr-search" type="text" class="form-input" style="flex:1;min-width:220px" placeholder="ابحث عن متدرب بالاسم..." value="' + esc(searchQuery || '') + '">' +
            '<button type="button" id="tr-clear" class="btn btn-secondary">مسح البحث</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="table">' +
            '<thead><tr>' +
              '<th>اسم المتدرب</th>' +
              '<th>الاشتراك الحالي</th>' +
              '<th>الحصص المستخدمة</th>' +
              '<th>الحصص المتبقية</th>' +
              '<th>المبلغ المتبقي</th>' +
              '<th>آخر حضور</th>' +
              '<th>الحالة</th>' +
            '</tr></thead>' +
            '<tbody>' + body + '</tbody>' +
          '</table>' +
        '</div>';
    }
  };
})(window);
