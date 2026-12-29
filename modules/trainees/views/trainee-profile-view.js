(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Trainees = JG.Modules.Trainees || {};

  JG.Modules.Trainees.ProfileView = {
    render: function (outlet, profile, activeTab) {
      var esc = JG.Dom.escapeHtml;
      var tr = profile.trainee;
      var sub = profile.currentSub;
      var i;
      var subRows = '';
      var tabBody = '';

      if (!profile.subscriptions.length) {
        subRows = '<tr><td colspan="9" class="empty-state">لا يوجد سجل اشتراكات.</td></tr>';
      } else {
        for (i = 0; i < profile.subscriptions.length; i++) {
          var s = profile.subscriptions[i];
          var st = JG.DB.getSubscriptionStatus(s);
          var rem = Math.max(0, s.totalSessions - s.usedSessions);
          var cls = st === 'active' ? 'badge-success' : (st === 'expired_sessions' ? 'badge-warning' : 'badge-error');
          var lbl = st === 'active' ? 'ساري' : 'منتهي';
          subRows +=
            '<tr>' +
              '<td>' + esc(s.planName) + (s.isMigrated ? ' <span class="badge badge-info">منقول</span>' : '') + '</td>' +
              '<td>' + esc(s.packageName) + '</td>' +
              '<td class="tabular-nums">' + JG.Format.currency(s.totalPrice) + '</td>' +
              '<td class="tabular-nums">' + esc(s.startDate) + '</td>' +
              '<td class="tabular-nums">' + esc(s.endDate) + '</td>' +
              '<td class="tabular-nums">' + s.totalSessions + '</td>' +
              '<td class="tabular-nums">' + s.usedSessions + '</td>' +
              '<td class="tabular-nums">' + rem + '</td>' +
              '<td><span class="badge ' + cls + '">' + lbl + '</span></td>' +
            '</tr>';
        }
      }

      if (activeTab === 'payments') {
        var payRows = '';
        if (!profile.payments.length) {
          payRows = '<tr><td colspan="4" class="empty-state">لا توجد مدفوعات مسجلة.</td></tr>';
        } else {
          for (i = 0; i < profile.payments.length; i++) {
            var p = profile.payments[i];
            payRows += '<tr><td class="tabular-nums">' + esc(p.paidAt) + '</td><td>' + esc(p.description) + '</td><td class="tabular-nums" style="color:var(--color-success);font-weight:600">' + JG.Format.currency(p.amount) + '</td><td>' + esc(p.notes || '—') + '</td></tr>';
          }
        }
        tabBody = '<div class="table-wrap"><table class="table"><thead><tr><th>تاريخ الدفع</th><th>البيان</th><th>المبلغ المستلم</th><th>ملاحظات</th></tr></thead><tbody>' + payRows + '</tbody></table></div>';
      } else {
        var attRows = '';
        if (!profile.attendance.length) {
          attRows = '<tr><td colspan="3" class="empty-state">لا يوجد سجل حضور.</td></tr>';
        } else {
          for (i = 0; i < profile.attendance.length; i++) {
            var a = profile.attendance[i];
            attRows += '<tr><td class="tabular-nums">' + esc(a.attendedAt) + '</td><td class="tabular-nums">#' + a.subscriptionId + '</td><td>' + (a.type === 'captain_override' ? '<span class="badge badge-warning">سماح من الكابتن</span>' : '<span class="badge badge-success">حضور عادي</span>') + '</td></tr>';
          }
        }
        tabBody = '<div class="table-wrap"><table class="table"><thead><tr><th>تاريخ الحضور</th><th>الاشتراك المرتبط</th><th>الحالة / نوع الحضور</th></tr></thead><tbody>' + attRows + '</tbody></table></div>';
      }

      var pct = sub && sub.totalSessions > 0 ? Math.min(100, Math.round((sub.usedSessions / sub.totalSessions) * 100)) : 0;

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">' + esc(tr.fullName) + '</h1>' +
            '<p class="page-subtitle">تاريخ التسجيل: ' + esc(tr.createdAt) + '</p>' +
          '</div>' +
          '<div class="actions-row">' +
            '<a href="#/trainees" class="btn btn-secondary">العودة لقائمة المتدربين</a>' +
            '<a href="#/subscriptions/renew?traineeId=' + tr.id + '" class="btn btn-primary">تجديد الاشتراك</a>' +
            (profile.totalDebt > 0 ? '<button type="button" id="btn-collect-debt" class="btn btn-success">تحصيل مديونية</button>' : '') +
            '<button type="button" id="btn-edit-trainee" class="btn btn-secondary">تعديل البيانات</button>' +
          '</div>' +
        '</div>' +

        (profile.totalDebt > 0 ?
          '<div class="alert alert-warning section-gap">' +
            '<span>توجد مديونية قائمة على المتدرب بإجمالي: <strong class="tabular-nums">' + JG.Format.currency(profile.totalDebt) + '</strong></span>' +
          '</div>' : '') +

        '<div class="grid-2 section-gap">' +
          '<div class="card">' +
            '<h2 class="card-title">بيانات الاشتراك الحالي</h2>' +
            (sub ?
              '<div class="kv-grid">' +
                '<div><div class="kv-label">نوع الاشتراك</div><div class="kv-value">' + esc(sub.planName) + '</div></div>' +
                '<div><div class="kv-label">مدة الاشتراك</div><div class="kv-value">' + esc(sub.packageName) + '</div></div>' +
                '<div><div class="kv-label">سعر الاشتراك</div><div class="kv-value tabular-nums">' + JG.Format.currency(sub.totalPrice) + '</div></div>' +
                '<div><div class="kv-label">بداية / نهاية</div><div class="kv-value tabular-nums">' + esc(sub.startDate) + ' → ' + esc(sub.endDate) + '</div></div>' +
              '</div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
              '<div class="stat-meta">' + sub.usedSessions + ' من ' + sub.totalSessions + ' حصة مستخدمة (متبقي ' + Math.max(0, sub.totalSessions - sub.usedSessions) + ' حصص)</div>'
              : '<p class="stat-meta">لا يوجد اشتراك حالي مسجل لهذا المتدرب.</p>') +
          '</div>' +
          '<div class="card">' +
            '<h2 class="card-title">الملخص المالي</h2>' +
            '<div class="kv-grid">' +
              '<div><div class="kv-label">سعر الاشتراك الحالي</div><div class="kv-value tabular-nums">' + (sub ? JG.Format.currency(sub.totalPrice) : '0 جنيه') + '</div></div>' +
              '<div><div class="kv-label">المدفوع للاشتراك الحالي</div><div class="kv-value tabular-nums" style="color:var(--color-success)">' + (sub ? JG.Format.currency(sub.paidAmount) : '0 جنيه') + '</div></div>' +
              '<div><div class="kv-label">المتبقي للاشتراك الحالي</div><div class="kv-value tabular-nums">' + (sub ? JG.Format.currency(sub.remainingDebt) : '0 جنيه') + '</div></div>' +
              '<div><div class="kv-label">إجمالي المديونية على كل الاشتراكات</div><div class="kv-value tabular-nums" style="color:' + (profile.totalDebt > 0 ? 'var(--color-error)' : 'var(--color-success)') + '">' + JG.Format.currency(profile.totalDebt) + '</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card section-gap">' +
          '<h2 class="card-title">سجل الاشتراكات</h2>' +
          '<div class="table-wrap" style="border:0"><table class="table"><thead><tr><th>نوع الاشتراك</th><th>المدة</th><th>السعر</th><th>البداية</th><th>النهاية</th><th>الإجمالي</th><th>المستخدم</th><th>المتبقي</th><th>الحالة</th></tr></thead><tbody>' + subRows + '</tbody></table></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="tabs-bar">' +
            '<button type="button" class="tab-btn' + (activeTab !== 'payments' ? ' is-active' : '') + '" data-tab="attendance">سجل الحضور</button>' +
            '<button type="button" class="tab-btn' + (activeTab === 'payments' ? ' is-active' : '') + '" data-tab="payments">سجل المدفوعات</button>' +
          '</div>' +
          tabBody +
        '</div>';
    }
  };
})(window);
