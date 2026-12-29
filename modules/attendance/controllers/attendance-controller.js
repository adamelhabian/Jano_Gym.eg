(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  JG.Modules = JG.Modules || {};
  JG.Modules.Attendance = JG.Modules.Attendance || {};

  JG.Modules.Attendance.Controller = {
    mount: function (outlet, queryObj) {
      var searchQuery = (queryObj && queryObj.q) ? queryObj.q : '';
      var selectedId = (queryObj && queryObj.traineeId) ? Number(queryObj.traineeId) : null;
      var lastBanner = '';

      function draw() {
        var matches = searchQuery ? JG.Modules.Attendance.Service.searchByName(searchQuery) : [];
        var detail = selectedId ? JG.Modules.Attendance.Service.getTraineeDetail(selectedId) : (matches.length === 1 ? matches[0] : null);

        JG.Modules.Attendance.View.render(outlet, searchQuery, matches, detail, lastBanner);

        var input = JG.Dom.qs('#att-search', outlet);
        var clearBtn = JG.Dom.qs('#att-clear', outlet);

        JG.Dom.on(input, 'input', function () {
          searchQuery = input.value;
          selectedId = null;
          lastBanner = '';
          draw();
          var nextInput = JG.Dom.qs('#att-search', outlet);
          if (nextInput) {
            nextInput.focus();
            var len = nextInput.value.length;
            if (nextInput.setSelectionRange) {
              nextInput.setSelectionRange(len, len);
            }
          }
        });

        JG.Dom.on(clearBtn, 'click', function () {
          searchQuery = '';
          selectedId = null;
          lastBanner = '';
          draw();
        });

        var selectRows = JG.Dom.qsa('[data-select-trainee]', outlet);
        var i;
        for (i = 0; i < selectRows.length; i++) {
          (function (row) {
            JG.Dom.on(row, 'click', function () {
              selectedId = Number(row.getAttribute('data-select-trainee'));
              lastBanner = '';
              draw();
            });
          })(selectRows[i]);
        }

        var checkBtn = JG.Dom.qs('[data-checkin]', outlet);
        if (checkBtn) {
          JG.Dom.on(checkBtn, 'click', function () {
            var trId = Number(checkBtn.getAttribute('data-checkin'));
            var d = JG.Modules.Attendance.Service.getTraineeDetail(trId);
            JG.Modal.open({
              title: 'تأكيد تسجيل الحضور',
              message: 'سيتم خصم حصة واحدة للمتدرب ' + d.trainee.fullName + ' لتصبح الحصص المتبقية ' + (d.remainingSessions - 1) + ' حصص.',
              confirmText: 'تأكيد تسجيل الحضور',
              onConfirm: function () {
                var res = JG.Modules.Attendance.Service.checkIn(trId, false);
                if (res.ok) {
                  lastBanner = 'تم تسجيل الحضور بنجاح.';
                  selectedId = trId;
                  draw();
                } else {
                  JG.Toast.error(res.error);
                }
              }
            });
          });
        }

        var ovBtn = JG.Dom.qs('[data-override]', outlet);
        if (ovBtn) {
          JG.Dom.on(ovBtn, 'click', function () {
            var trId = Number(ovBtn.getAttribute('data-override'));
            var d = JG.Modules.Attendance.Service.getTraineeDetail(trId);
            JG.Modal.open({
              title: 'تأكيد السماح بالحضور من الكابتن',
              message: 'سيتم تسجيل حضور استثنائي للمتدرب ' + d.trainee.fullName + ' وخصم حصة واحدة لتصبح المتبقية ' + (d.remainingSessions - 1) + ' حصص، مع بقاء تاريخ الانتهاء الأصلي (' + d.subscription.endDate + ') دون تغيير.',
              confirmText: 'تأكيد تسجيل الحضور',
              onConfirm: function () {
                var res = JG.Modules.Attendance.Service.checkIn(trId, true);
                if (res.ok) {
                  lastBanner = 'تم تسجيل الحضور بموافقة الكابتن بنجاح.';
                  selectedId = trId;
                  draw();
                } else {
                  JG.Toast.error(res.error);
                }
              }
            });
          });
        }
      }

      draw();
    }
  };
})(window);
