(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Dashboard = JG.Modules.Dashboard || {};

  JG.Modules.Dashboard.Controller = {
    mount: function (outlet) {
      var data = JG.Modules.Dashboard.Service.getSummary();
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
    }
  };
})(window);
