# Jano Gym — دليل التشغيل والتثبيت (Windows 7 32-bit)

## 1. المتطلبات الأساسية على جهاز العميل
- نظام **Windows 7 Ultimate 32-bit**.
- **PHP 7.4.x (x86 / 32-bit)** موضوع داخل مجلد `php\` بجوار المشروع (أو مضاف إلى `PATH`).
- **Microsoft Visual C++ 2015–2019 Redistributable (x86)**.
- الامتدادات المطلوبة في `php.ini`:
  - `extension=pdo_sqlite`
  - `extension=sqlite3`
  - `extension=openssl`
  - `extension=mbstring`
- متصفح **Google Chrome** (حتى الإصدار `109` على Windows 7) أو **Firefox ESR 115**.

## 2. هيكل مجلد التسليم النهائي
```text
JanoGym/
├── index.html
├── router.php
├── start-janogym.bat
├── stop-janogym.bat
├── backup-db.bat
├── assets/
├── core/
├── shared/
├── modules/
├── api/
├── storage/          (يحتوي على janogym.sqlite بعد التهيئة)
└── php/              (نسخة PHP 7.4 x86 المحمولة)
```
> لا تُنقل مجلدات التطوير (`.git`, `tests`, قواعد البيانات التجريبية) إلى جهاز العميل.

## 3. التهيئة الأولى (مرة واحدة فقط)
```cmd
set JANOGYM_MEN_PASSWORD=كلمة_مرور_الرجالي
set JANOGYM_WOMEN_PASSWORD=كلمة_مرور_الحريمي
php\php.exe api\seed.php
```
- **آمن للتشغيل المتكرر**: يستخدم `INSERT OR IGNORE` ولن يمسح البيانات أو يغيّر كلمات المرور الموجودة.

## 4. التشغيل والإيقاف اليومي
- **التشغيل**: أنشئ اختصاراً على سطح المكتب لملف `start-janogym.bat`.
  - يشغّل الخادم المحلي على `http://127.0.0.1:8080/index.html?mode=php`.
  - يمنع تشغيل نسختين مكررتين من الخادم.
  - ينتظر جاهزية الخادم قبل فتح المتصفح.
- **الإيقاف**: شغّل `stop-janogym.bat` لإيقاف خادم Jano Gym فقط.

## 5. النسخ الاحتياطي والاستعادة
- **النسخ الاحتياطي**: شغّل `backup-db.bat` (أو مرّر مسار فلاشة USB مثل `backup-db.bat E:\JanoBackups`).
  - يقوم بعمل `PRAGMA wal_checkpoint(FULL)` ثم `VACUUM INTO` لإنتاج نسخة متسقة ومؤرّخة دون المساس بالقاعدة النشطة.
- **الاستعادة**:
  1. أوقف الخادم عبر `stop-janogym.bat`.
  2. انسخ ملف النسخة الاحتياطية مكان `storage\janogym.sqlite`.
  3. احذف أي ملفات `janogym.sqlite-wal` أو `janogym.sqlite-shm` قديمة إن وجدت.
  4. أعد تشغيل `start-janogym.bat`.
