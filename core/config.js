(function (window) {
  'use strict';

  var JG = window.JanoGym = window.JanoGym || {};

  JG.Config = {
    APP_NAME: 'Jano Gym',
    APP_TITLE_AR: 'نظام إدارة الجيم',
    VERSION: '0.1.0-foundation',
    CURRENCY_AR: 'جنيه',
    DEFAULT_SECTION: 'men',
    SECTIONS: {
      men: { id: 'men', nameAr: 'القسم الرجالي', active: true },
      women: { id: 'women', nameAr: 'القسم الحريمي', active: false }
    },
    API: {
      MODE: 'mock', // 'mock' | 'php'
      BASE_URL: '/api',
      TIMEOUT_MS: 10000
    },
    ROUTES: {
      LOGIN: '/login',
      DASHBOARD: '/dashboard',
      ATTENDANCE: '/attendance',
      TRAINEES: '/trainees',
      SUBSCRIPTIONS: '/subscriptions',
      ACCOUNTS: '/accounts',
      QUICK_SERVICES: '/quick-services',
      USERS: '/users',
      SETTINGS: '/settings'
    },
    STORAGE_PREFIX: 'janogym_'
  };
})(window);
