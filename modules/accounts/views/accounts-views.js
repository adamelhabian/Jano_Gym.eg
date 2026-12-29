(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Accounts = JG.Modules.Accounts || {};

  JG.Modules.Accounts.Views = {
    renderMain: function (outlet, data, period) {
      var esc = JG.Dom.escapeHtml;
      var periods = [
        { k: 'today', l: 'النهارده' },
        { k: 'week', l: 'الأسبوع ده' },
        { k: 'month', l: 'الشهر ده' },
        { k: 'year', l: 'السنة دي' },
        { k: 'custom', l: 'فترة محددة' }
      ];
      var pills = '';
      var i;
      for (i = 0; i < periods.length; i++) {
        pills += '<button type="button" class="pill-btn' + (period === periods[i].k ? ' is-active' : '') + '" data-period="' + periods[i].k + '">' + periods[i].l + '</button>';
      }

      var movRows = '';
      if (!data.movements.length) {
        movRows = '<tr><td colspan="4" class="empty-state">لا توجد حركات مالية في هذه الفترة.</td></tr>';
      } else {
        for (i = 0; i < data.movements.length; i++) {
          var m = data.movements[i];
          movRows +=
            '<tr>' +
              '<td class="tabular-nums">' + esc(m.date) + '</td>' +
              '<td>' + esc(m.description) + '</td>' +
              '<td><span class="badge ' + (m.isIncome ? 'badge-success' : 'badge-error') + '">' + m.type + '</span></td>' +
              '<td class="tabular-nums" style="font-weight:700;color:' + (m.isIncome ? 'var(--color-success)' : 'var(--color-error)') + '">' + (m.isIncome ? '+' : '-') + JG.Format.currency(m.amount) + '</td>' +
            '</tr>';
        }
      }

      var debtRows = '';
      if (!data.debts.length) {
        debtRows = '<div class="empty-state">لا توجد مديونيات متبقية حالياً.</div>';
      } else {
        for (i = 0; i < data.debts.length; i++) {
          var d = data.debts[i];
          debtRows +=
            '<div class="list-row">' +
              '<div><strong>' + esc(d.traineeName) + '</strong><div class="stat-meta">' + esc(d.description) + '</div></div>' +
              '<div class="actions-row">' +
                '<span class="tabular-nums" style="color:var(--color-error);font-weight:700">' + JG.Format.currency(d.amount) + '</span>' +
                '<a href="#/accounts/cancel-debt?subId=' + d.subId + '" class="btn btn-secondary">إلغاء المديونية</a>' +
              '</div>' +
            '</div>';
        }
      }

      outlet.innerHTML =
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">الحسابات</h1>' +
            '<p class="page-subtitle">تابع الواردات والصادرات وحسابات الجيم.</p>' +
          '</div>' +
          '<a href="#/trainees/new" class="btn btn-primary">تسجيل متدرب جديد</a>' +
        '</div>' +
        '<div class="card card-compact section-gap">' +
          '<div class="filter-pills">' + pills + '</div>' +
          (period === 'custom' ?
            '<div class="actions-row" style="margin-top:12px">' +
              '<label class="stat-meta">من تاريخ <input id="acc-from" type="date" class="form-input tabular-nums" value="' + data.range.from + '"></label>' +
              '<label class="stat-meta">إلى تاريخ <input id="acc-to" type="date" class="form-input tabular-nums" value="' + data.range.to + '"></label>' +
              '<button type="button" id="acc-apply-range" class="btn btn-primary">تطبيق</button>' +
            '</div>' : '') +
        '</div>' +
        '<div class="grid-3 section-gap">' +
          '<div class="card card-compact"><div class="stat-label">إجمالي الواردات</div><div class="stat-value is-success tabular-nums">' + JG.Format.currency(data.totalIncome) + '</div><div class="stat-meta">المبالغ المستلمة فعلياً خلال الفترة</div></div>' +
          '<div class="card card-compact"><div class="stat-label">إجمالي الصادرات</div><div class="stat-value is-error tabular-nums">' + JG.Format.currency(data.totalExpense) + '</div><div class="stat-meta">المصروفات المسجلة خلال الفترة</div></div>' +
          '<div class="card card-compact"><div class="stat-label">الصافي</div><div class="stat-value tabular-nums">' + JG.Format.currency(data.net) + '</div><div class="stat-meta">الواردات الفعلية ناقص الصادرات</div></div>' +
        '</div>' +
        '<div class="card section-gap">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">' +
            '<h2 class="card-title" style="margin:0">الحركات المالية</h2>' +
            '<div class="actions-row">' +
              '<a href="#/accounts/income" class="btn btn-success">تسجيل وارد جديد</a>' +
              '<a href="#/accounts/expense" class="btn btn-secondary">تسجيل مصروف جديد</a>' +
            '</div>' +
          '</div>' +
          '<div class="table-wrap" style="border:0"><table class="table"><thead><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>المبلغ</th></tr></thead><tbody>' + movRows + '</tbody></table></div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px">' +
            '<div><h2 class="card-title" style="margin:0">المديونيات المتبقية</h2><p class="stat-meta">مبالغ مستحقة على المتدربين (لا تُحسب ضمن الواردات الفعلية حتى يتم دفعها).</p></div>' +
            '<span class="badge badge-error tabular-nums">إجمالي المديونيات: ' + JG.Format.currency(data.totalDebts) + '</span>' +
          '</div>' +
          debtRows +
        '</div>';
    },

    renderNewExpense: function (outlet) {
      outlet.innerHTML =
        '<div class="page-header">' +
          '<div><h1 class="page-title">تسجيل مصروف جديد</h1><p class="page-subtitle">تسجيل مصروف جديد وإضافته إلى الحركات المالية.</p></div>' +
          '<a href="#/accounts" class="btn btn-secondary">العودة للحسابات</a>' +
        '</div>' +
        '<form id="exp-form" class="card" novalidate>' +
          '<div id="exp-error" class="alert alert-error" style="display:none"><span></span></div>' +
          '<div class="form-group"><label class="form-label" for="exp-title">اسم المصروف *</label><input id="exp-title" type="text" class="form-input" placeholder="مثال: فاتورة كهرباء أو صيانة جهاز"></div>' +
          '<div class="form-group"><label class="form-label" for="exp-details">البيان / التفاصيل (اختياري)</label><input id="exp-details" type="text" class="form-input"></div>' +
          '<div class="grid-2">' +
            '<div class="form-group"><label class="form-label" for="exp-amount">المبلغ (جنيه مصري) *</label><input id="exp-amount" type="number" class="form-input tabular-nums"></div>' +
            '<div class="form-group"><label class="form-label" for="exp-date">التاريخ *</label><input id="exp-date" type="date" class="form-input tabular-nums" value="' + JG.DB.today() + '"></div>' +
          '</div>' +
          '<div class="actions-row"><button type="submit" class="btn btn-primary">حفظ المصروف</button><a href="#/accounts" class="btn btn-secondary">إلغاء</a></div>' +
        '</form>';
    },

    renderNewIncome: function (outlet) {
      outlet.innerHTML =
        '<div class="page-header">' +
          '<div><h1 class="page-title">تسجيل وارد جديد</h1><p class="page-subtitle">حركة وارد يدوية مستقلة عن مدفوعات الاشتراكات والتجديدات التلقائية.</p></div>' +
          '<a href="#/accounts" class="btn btn-secondary">العودة للحسابات</a>' +
        '</div>' +
        '<form id="inc-form" class="card" novalidate>' +
          '<div id="inc-error" class="alert alert-error" style="display:none"><span></span></div>' +
          '<div class="form-group"><label class="form-label" for="inc-title">اسم الوارد *</label><input id="inc-title" type="text" class="form-input" placeholder="مثال: بيع مياه أو مكملات"></div>' +
          '<div class="grid-2">' +
            '<div class="form-group"><label class="form-label" for="inc-amount">القيمة (جنيه مصري) *</label><input id="inc-amount" type="number" class="form-input tabular-nums"></div>' +
            '<div class="form-group"><label class="form-label" for="inc-date">التاريخ *</label><input id="inc-date" type="date" class="form-input tabular-nums" value="' + JG.DB.today() + '"></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="inc-notes">ملاحظات (اختياري)</label><input id="inc-notes" type="text" class="form-input"></div>' +
          '<div class="actions-row"><button type="submit" class="btn btn-primary">حفظ الوارد</button><a href="#/accounts" class="btn btn-secondary">إلغاء</a></div>' +
        '</form>';
    },

    renderCancelDebt: function (outlet, detail) {
      var esc = JG.Dom.escapeHtml;
      var sub = detail.subscription;
      var tr = detail.trainee;
      outlet.innerHTML =
        '<div class="page-header">' +
          '<div><h1 class="page-title">إلغاء المديونية</h1><p class="page-subtitle">توثيق إلغاء مديونية متدرب مع حفظ سجل التدقيق وتحديث الرصيد المتبقي.</p></div>' +
          '<a href="#/accounts" class="btn btn-secondary">العودة للحسابات</a>' +
        '</div>' +
        '<div class="card section-gap">' +
          '<div class="kv-grid">' +
            '<div><div class="kv-label">اسم المتدرب</div><div class="kv-value">' + esc(tr ? tr.fullName : 'متدرب') + '</div></div>' +
            '<div><div class="kv-label">تفاصيل الاشتراك</div><div class="kv-value">اشتراك ' + esc(sub.planName) + ' — بدأ ' + esc(sub.startDate) + '</div></div>' +
            '<div><div class="kv-label">المبلغ المستحق الحالي</div><div class="kv-value tabular-nums" style="color:var(--color-error)">' + JG.Format.currency(sub.remainingDebt) + '</div></div>' +
          '</div>' +
        '</div>' +
        '<div class="alert alert-warning"><span>لن يتم تسجيل المبلغ الملغى كـ «وارد» أو «مصروف»، ولن يُحذف سجل المديونية أو المدفوعات السابقة؛ بل يُحفظ سجل تدقيق للإلغاء وتُحدث قيمة المديونية المتبقية فقط.</span></div>' +
        '<div class="card">' +
          '<div class="form-group"><label class="form-label" for="cd-reason">سبب الإلغاء / الوصف (اختياري)</label><input id="cd-reason" type="text" class="form-input" placeholder="مثال: إعفاء من إدارة الجيم"></div>' +
          '<div class="actions-row">' +
            '<button type="button" id="cd-confirm" class="btn btn-danger">تأكيد إلغاء المديونية</button>' +
            '<a href="#/accounts" class="btn btn-secondary">إلغاء / رجوع</a>' +
          '</div>' +
        '</div>';
    }
  };
})(window);
