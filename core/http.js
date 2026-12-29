(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};
  var csrfToken = '';

  function buildUrl(path) {
    var base = (JG.Config && JG.Config.API && JG.Config.API.BASE_URL) ? JG.Config.API.BASE_URL : '/api';
    if (path.indexOf('http://') === 0 || path.indexOf('https://') === 0) {
      return path;
    }
    return base.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
  }

  function request(method, path, data, callback) {
    var xhr = new window.XMLHttpRequest();
    var url = buildUrl(path);
    var timeout = (JG.Config && JG.Config.API && JG.Config.API.TIMEOUT_MS) ? JG.Config.API.TIMEOUT_MS : 10000;
    var done = false;

    function finish(err, response) {
      if (done) {
        return;
      }
      done = true;
      if (typeof callback === 'function') {
        callback(err, response);
      }
    }

    xhr.open(method, url, true);
    xhr.timeout = timeout;
    xhr.setRequestHeader('Accept', 'application/json');

    if (JG.Section && typeof JG.Section.getCurrentId === 'function') {
      xhr.setRequestHeader('X-Jano-Section', JG.Section.getCurrentId());
    }

    if (data !== null && data !== undefined) {
      xhr.setRequestHeader('Content-Type', 'application/json;charset=UTF-8');
    }

    if (csrfToken && (method === 'POST' || method === 'PUT' || method === 'DELETE')) {
      xhr.setRequestHeader('X-CSRF-Token', csrfToken);
    }

    xhr.onreadystatechange = function () {
      var parsed;
      if (xhr.readyState !== 4) {
        return;
      }
      if (xhr.status === 0) {
        finish({ status: 0, message: 'تعذر الاتصال بالخادم.' }, null);
        return;
      }
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch (e) {
        parsed = { raw: xhr.responseText };
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (parsed && parsed.csrfToken) {
          csrfToken = String(parsed.csrfToken);
        }
        finish(null, parsed);
      } else {
        if (xhr.status === 401 && JG.EventBus) {
          JG.EventBus.emit('auth:unauthorized', { path: path });
        }
        finish({ status: xhr.status, data: parsed, message: (parsed && parsed.message) ? parsed.message : 'حدث خطأ أثناء تنفيذ الطلب.' }, null);
      }
    };

    xhr.ontimeout = function () {
      finish({ status: 408, message: 'انتهت مهلة الاتصال بالخادم.' }, null);
    };

    xhr.onerror = function () {
      finish({ status: 0, message: 'حدث خطأ في الشبكة.' }, null);
    };

    try {
      xhr.send(data !== null && data !== undefined ? JSON.stringify(data) : null);
    } catch (e) {
      finish({ status: 0, message: 'تعذر إرسال الطلب.' }, null);
    }
  }

  JG.Http = {
    setCsrfToken: function (token) {
      csrfToken = token ? String(token) : '';
    },
    getCsrfToken: function () {
      return csrfToken;
    },
    clearCsrfToken: function () {
      csrfToken = '';
    },
    get: function (path, callback) {
      request('GET', path, null, callback);
    },
    post: function (path, data, callback) {
      request('POST', path, data, callback);
    },
    put: function (path, data, callback) {
      request('PUT', path, data, callback);
    },
    del: function (path, callback) {
      request('DELETE', path, null, callback);
    }
  };
})(window);
