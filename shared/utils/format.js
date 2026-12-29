(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var currencyLabel = (JG.Config && JG.Config.CURRENCY_AR) ? JG.Config.CURRENCY_AR : 'جنيه';

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  JG.Format = {
    currency: function (amount) {
      var num = Number(amount);
      if (isNaN(num)) {
        num = 0;
      }
      var fixed = Math.round(num * 100) / 100;
      var parts = String(fixed).split('.');
      var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      var decPart = parts.length > 1 ? '.' + parts[1] : '';
      return intPart + decPart + ' ' + currencyLabel;
    },

    number: function (value) {
      var num = Number(value);
      if (isNaN(num)) {
        return '0';
      }
      return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },

    dateShort: function (dateInput) {
      var d = dateInput instanceof Date ? dateInput : new Date(dateInput);
      if (isNaN(d.getTime())) {
        return '';
      }
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    },

    phone: function (raw) {
      return raw ? String(raw).replace(/[^\d+]/g, '') : '';
    }
  };
})(window);
