(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Attendance = JG.Modules.Attendance || {};

  function renderTraineeCard(detail) {
    var esc = JG.Dom.escapeHtml;
    var sub = detail.subscription;
    var status = detail.status;
    var badge = '';
    var notice = '';
    var actions = '';

    if (!sub) {
      return '<div class="card"><p>لا يوجد اشتراك مسجل لهذا المتدرب.</p><div style="margin-top:12px"><a href="#/subscriptions/renew?traineeId=' + detail.trainee.id + '" class="btn btn-primary">تجديد الاشتراك</a></div></div>';
    }

    if (status === 'active') {
      badge = '<span class="badge badge-success">اشتراك ساري</span>';
      if (detail.totalDebt > 0) {
        notice = '<div class="alert alert-warning"><span>تنبيه: لسه فيه مبلغ متبقي على المتدرب: <strong>' + JG.Format.currency(detail.totalDebt) + '</strong></span></div>';
      }
      actions =
        '<button type="button" class="btn btn-primary" data-checkin="' + detail.trainee.id + '">تسجيل حضور</button>';
    } else if (status === 'active_empty') {
      badge = '<span class="badge badge-warning">اشتراك ساري • 0 حصة</span>';
      notice = '<div class="alert alert-warning"><span>تم استهلاك جميع حصص الاشتراك بالكامل — لا يمكن تسجيل حضور ويلزم تجديد الاشتراك.</span></div>';
      actions = '<a href="#/subscriptions/renew?traineeId=' + detail.trainee.id + '" class="btn btn-primary">تجديد الاشتراك</a>';
    } else if (status === 'expired_sessions') {
      badge = '<span class="badge badge-warning">اشتراك منتهي • حصص متبقية</span>';
      notice = '<div class="alert alert-warning"><span>انتهت مدة الاشتراك بتاريخ ' + esc(sub.endDate) + ' — ولسه فيه <strong>' + detail.remainingSessions + ' حصص متبقية</strong>.</span></div>';
      actions =
        '<button type="button" class="btn btn-primary" data-override="' + detail.trainee.id + '">سماح من الكابتن</button>' +
        '<a href="#/subscriptions/renew?traineeId=' + detail.trainee.id + '" class="btn btn-secondary">تجديد الاشتراك</a>';
    } else {
      badge = '<span class="badge badge-error">اشتراك منتهي • 0 حصة</span>';
      notice = '<div class="alert alert-error"><span>انتهى الاشتراك وتم استهلاك جميع الحصص بالكامل — لا يمكن السماح بالحضور ويلزم تجديد الاشتراك.</span></div>';
      actions = '<a href="#/subscriptions/renew?traineeId=' + detail.trainee.id + '" class="btn btn-primary">تجديد الاشتراك</a>';
    }

    return (
      '<div class="card section-gap">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px">' +
          '<div>' +
            '<h2 class="card-title" style="margin:0">' + esc(detail.trainee.fullName) + '</h2>' +
            '<p class="stat-meta">نوع الاشتراك: ' + esc(sub.planName) + ' • مدة الاشتراك: ' + esc(sub.packageName) + '</p>' +
          '</div>' +
          badge +
        '</div>' +
        notice +
        '<div class="kv-grid" style="margin:16px 0">' +
          '<div><div class="kv-label">الحصص المتبقية</div><div class="kv-value tabular-nums">' + detail.remainingSessions + ' حصة</div></div>' +
          '<div><div class="kv-label">الحصص المستخدمة</div><div class="kv-value tabular-nums">' + sub.usedSessions + ' من ' + sub.totalSessions + '</div></div>' +
          '<div><div class="kv-label">بداية الاشتراك</div><div class="kv-value tabular-nums">' + esc(sub.startDate) + '</div></div>' +
          '<div><div class="kv-label">نهاية الاشتراك</div><div class="kv-value tabular-nums">' + esc(sub.endDate) + '</div></div>' +
          '<div><div class="kv-label">آخر حضور</div><div class="kv-value tabular-nums">' + esc(detail.lastAttendance) + '</div></div>' +
        '</div>' +
        '<div class="actions-row">' + actions + '</div>' +
      '</div>'
    );
  }

  JG.Modules.Attendance.View = {
    renderTraineeCard: renderTraineeCard,
    render: function (outlet, query, matches, selectedDetail, banner) {
      var esc = JG.Dom.escapeHtml;
      var bodyHtml = '';
      var i;

      if (selectedDetail) {
        bodyHtml = renderTraineeCard(selectedDetail);
      } else if (!query) {
        bodyHtml = '<div class="card empty-state">اكتب اسم المتدرب علشان تسجل حضوره.<br><span class="stat-meta">ابدأ بكتابة أول حرفين من الاسم في خانة البحث فوق.</span></div>';
      } else if (!matches.length) {
        bodyHtml = '<div class="card empty-state">لا توجد نتائج مطابقة للاسم: <strong>' + esc(query) + '</strong></div>';
      } else {
        bodyHtml = '<div class="card" style="padding:0"><div style="padding:12px 16px;border-bottom:1px solid var(--color-outline);font-weight:600">نتائج مطابقة للاسم (' + matches.length + ' متدرب)</div>';
        for (i = 0; i < matches.length; i++) {
          var m = matches[i];
          var cls = m.status === 'active' ? 'badge-success' : ((m.status === 'expired_sessions' || m.status === 'active_empty') ? 'badge-warning' : 'badge-error');
          var lbl = m.status === 'active' ? 'ساري' : (m.status === 'active_empty' ? 'ساري • 0 حصة' : (m.status === 'expired_sessions' ? 'منتهي • حصص متبقية' : 'منتهي • 0 حصة'));
          bodyHtml +=
            '<div class="list-row is-clickable" data-select-trainee="' + m.trainee.id + '">' +
              '<div><strong>' + esc(m.trainee.fullName) + '</strong><div class="stat-meta">المتبقي: ' + m.remainingSessions + ' حصة</div></div>' +
              '<span class="badge ' + cls + '">' + lbl + '</span>' +
            '</div>';
        }
        bodyHtml += '</div>';
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">تسجيل الحضور</h1>' +
            '<p class="page-subtitle">ابحث عن المتدرب وسجل حضوره بسهولة.</p>' +
          '</div>' +
          '<a href="#/trainees/new" class="btn btn-primary">تسجيل متدرب جديد</a>' +
        '</div>' +
        (banner ? '<div class="alert alert-success"><span>' + esc(banner) + '</span></div>' : '') +
        '<div class="card section-gap">' +
          '<div class="form-group" style="margin:0">' +
            '<label class="form-label" for="att-search">البحث عن المتدرب بالاسم</label>' +
            '<div class="actions-row">' +
              '<input id="att-search" type="text" class="form-input" style="flex:1;min-width:220px" placeholder="اكتب اسم المتدرب..." value="' + esc(query || '') + '">' +
              '<button type="button" id="att-clear" class="btn btn-secondary">مسح البحث</button>' +
            '</div>' +
            '<div class="stat-meta" style="margin-top:6px">البحث بالاسم فقط — بدون رقم موبايل أو كود</div>' +
          '</div>' +
        '</div>' +
        bodyHtml;
    }
  };
})(window);
