(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Dashboard = JG.Modules.Dashboard || {};

  JG.Modules.Dashboard.Controller = {
    mount: function (outlet) {
      outlet.innerHTML = '<div class="card empty-state">جاري تحميل البيانات...</div>';
      JG.Modules.Dashboard.Service.getSummaryAsync(function (err, data) {
        if (err || !data) {
          outlet.innerHTML = '<div class="alert alert-error"><span>' + JG.Dom.escapeHtml((err && err.message) || 'تعذر تحميل البيانات.') + '</span></div>';
          return;
        }
        JG.Modules.Dashboard.View.render(outlet, data);

        var rows = JG.Dom.qsa('[data-trainee-id]', outlet);
        var i;
        for (i = 0; i < rows.length; i++) {
          (function (row) {
            JG.Dom.on(row, 'click', function () {
              JG.Router.navigate('/trainees/profile?id=' + row.getAttribute('data-trainee-id'));
            });
          })(rows[i]);
        }
      });
    }
  };
})(window);
