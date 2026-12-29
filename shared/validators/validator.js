(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};

  function isBlank(value) {
    return value === null || value === undefined || String(value).replace(/^\s+|\s+$/g, '') === '';
  }

  JG.Validator = {
    required: function (value, message) {
      return isBlank(value) ? (message || 'هذا الحقل مطلوب.') : null;
    },

    minLength: function (value, min, message) {
      var str = isBlank(value) ? '' : String(value).replace(/^\s+|\s+$/g, '');
      return str.length < min ? (message || ('يجب إدخال ' + min + ' أحرف على الأقل.')) : null;
    },

    phone: function (value, message) {
      if (isBlank(value)) {
        return null;
      }
      var digits = String(value).replace(/\D/g, '');
      return (digits.length < 8 || digits.length > 15) ? (message || 'رقم الهاتف غير صحيح.') : null;
    },

    positiveNumber: function (value, message) {
      var num = Number(value);
      return (isBlank(value) || isNaN(num) || num <= 0) ? (message || 'أدخل رقماً أكبر من صفر.') : null;
    },

    nonNegativeNumber: function (value, message) {
      var num = Number(value);
      return (isBlank(value) || isNaN(num) || num < 0) ? (message || 'أدخل رقماً صحيحاً غير سالب.') : null;
    },

    validate: function (rulesMap, data) {
      var field;
      var checks;
      var i;
      var err;
      var errors = {};
      var valid = true;

      for (field in rulesMap) {
        if (!rulesMap.hasOwnProperty(field)) {
          continue;
        }
        checks = rulesMap[field] || [];
        for (i = 0; i < checks.length; i++) {
          err = checks[i](data ? data[field] : undefined);
          if (err) {
            errors[field] = err;
            valid = false;
            break;
          }
        }
      }

      return { valid: valid, errors: errors };
    }
  };
})(window);
