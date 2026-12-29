(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Dashboard = JG.Modules.Dashboard || {};

  JG.Modules.Dashboard.Service = {
    getSummaryAsync: function (cb) {
      if (JG.Auth && JG.Auth.isPhpMode && JG.Auth.isPhpMode()) {
        JG.Http.get('/dashboard', function (err, res) {
          if (err || !res || !res.ok) {
            cb(err || { message: 'تعذر تحميل بيانات الرئيسية.' }, null);
            return;
          }
          cb(null, res);
        });
        return;
      }
      cb(null, JG.Modules.Dashboard.Service.getSummary());
    },

    getSummary: function () {
      var today = JG.DB.today();
      var monthPrefix = today.slice(0, 7);
      var trainees = JG.DB.listBySection('trainees');
      var attendance = JG.DB.listBySection('attendance');
      var settings = JG.DB.getSettings();
      var i;
      var sub;
      var status;
      var todayAttendance = 0;
      var activeTrainees = 0;
      var newThisMonth = 0;
      var expiringToday = 0;
      var traineeMap = {};

      for (i = 0; i < trainees.length; i++) {
        traineeMap[trainees[i].id] = trainees[i];
        if (String(trainees[i].createdAt || '').indexOf(monthPrefix) === 0) {
          newThisMonth++;
        }
        sub = JG.DB.getLatestSubscription(trainees[i].id);
        if (sub) {
          status = JG.DB.getSubscriptionStatus(sub, today);
          if (status === 'active') {
            activeTrainees++;
          }
          if (sub.endDate === today) {
            expiringToday++;
          }
        }
      }

      for (i = 0; i < attendance.length; i++) {
        if (String(attendance[i].attendedAt || '').indexOf(today) === 0) {
          todayAttendance++;
        }
      }

      var recent = attendance.slice(0).sort(function (a, b) {
        return a.attendedAt < b.attendedAt ? 1 : (a.attendedAt > b.attendedAt ? -1 : 0);
      }).slice(0, 5);

      var recentRows = [];
      for (i = 0; i < recent.length; i++) {
        var tr = traineeMap[recent[i].traineeId];
        recentRows.push({
          traineeId: recent[i].traineeId,
          name: tr ? tr.fullName : 'متدرب',
          time: String(recent[i].attendedAt || '').split(' ')[1] || recent[i].attendedAt,
          type: recent[i].type
        });
      }

      return {
        today: today,
        todayAttendance: todayAttendance,
        activeTrainees: activeTrainees,
        newThisMonth: newThisMonth,
        expiringToday: expiringToday,
        settings: settings,
        recentAttendance: recentRows
      };
    }
  };
})(window);
