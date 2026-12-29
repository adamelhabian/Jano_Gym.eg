# Jano Gym — Frontend Progress & Final Audit

## Status
- **Phase**: Complete frontend implemented and audited (no backend implemented).
- **Stitch Source**: `projects/15863166928494932537` (Jano Gym)
- **Working Tree**: Clean on `main`.

## Completed Screens & Routes (14 Routes Covering All 16 Stitch Screens)
- `#/login` — تسجيل الدخول (`modules/users/`)
- `#/dashboard` — الرئيسية (`modules/dashboard/`)
- `#/attendance` — تسجيل الحضور (active, expired with sessions + captain override, expired empty/blocked) (`modules/attendance/`)
- `#/quick-services` — تسجيل خدمة سريعة (`single_session`, `sauna_steam`, `jacuzzi`) (`modules/quick-services/`)
- `#/trainees` — المتدربين (`modules/trainees/`)
- `#/trainees/new` — تسجيل متدرب جديد (`modules/trainees/`)
- `#/trainees/migrate` — نقل بيانات متدرب حالي (`modules/trainees/`)
- `#/trainees/profile?id=...` — ملف المتدرب (`modules/trainees/`)
- `#/subscriptions/renew?traineeId=...` — تجديد الاشتراك (`modules/subscriptions/`)
- `#/accounts` — الحسابات (`modules/accounts/`)
- `#/accounts/expense` — تسجيل مصروف جديد (`modules/accounts/`)
- `#/accounts/income` — تسجيل وارد جديد (`modules/accounts/`)
- `#/accounts/cancel-debt?subId=...` — إلغاء المديونية (`modules/accounts/`)
- `#/settings` — الإعدادات (`modules/settings/`)

## Verified Test Results (Executed via Node `vm` Harness)
- `tests/foundation-tests.html`: **14 passed / 0 failed**
- `tests/business-rules-tests.html`: **27 passed / 0 failed**
- `node --check` on all `.js` files: **0 syntax errors**
- Static audit: **0 missing assets**, **0 unregistered routes**, **0 ES6/modern API leaks**, **0 external URLs**.

## Recent Updates
- Implemented Trainees debt collection workflow (`تحصيل مديونية`) strictly inside the **Trainees** module — Attendance remains completely untouched (`dc9130f`, `a50e451`).
- Added section-isolated `JG.DB.collectDebt` and `JG.DB.getTraineeDebtSubscriptions` helpers (reused by Trainees service), duplicate-submission guard in `JG.Modal`, name search in the Trainees list view, and a live-preview debt collection modal on Trainee Profile.
- Added 7 business-rule tests covering zero/negative/excessive rejection, partial & full multiple collections, income/net/expense invariants, no automatic attendance/renewal, settled-debt duplicate prevention, and Men/Women section isolation.
- Fixed Attendance subscription state logic to enforce all 4 exact states (`active`, `active_empty`, `expired_sessions`, `expired_empty`) — removing the renew button from `active`, keeping captain override strictly to `expired_sessions`, and verifying all button/session/expiry/renewal effects in tests (`0f8348c`).
- Refined Dashboard visual appearance to match Stitch (`#EFF0FF` primary stat card, `#EFF3FA` secondary stat cards, `#102E70` Deep Blue titles, inline SVG icons on stat & quick-action cards, soft date pill) while preserving the single-row `grid-4` layout (`8941d10`).
- Changed displayed currency label from `ج.م` to `جنيه` across config, formatter, views, and tests (`c06dbd7`).
- Added inline SVG icons to all 5 sidebar navigation items and logout using `JG.Icons` (`8679d8d`).
- Made trainee name optional for `single_session` quick service while keeping amount (`> 0`) and date required, with updated business-rule tests (`2922406`).

## Remaining Limitations & Known Notes
1. **Self-hosted Cairo fonts included**: Arabic and Latin `.woff2` files for weights `400`, `600`, and `700` are now stored locally in `assets/fonts/` and declared with `unicode-range` in `assets/css/fonts.css` — zero missing assets and zero external CDN requests.
2. **Browser visual/DOM audit not executed**: Live Chrome audit was blocked because Chrome remote debugging (`DevToolsActivePort`) was not enabled on this machine. All JS logic and test suites were executed via Node `vm`, and CSS tokens were matched against Stitch screen HTML.
3. **Windows 7 browser requirement**: JavaScript is pure ES5 (zero modern API leaks). CSS uses CSS custom properties (`var(--...)`) and CSS Grid, so the target machine should run **Chrome 57+** (up to Chrome 109 on Win7) or **Firefox 52+** (up to Firefox ESR 115 on Win7) — not IE11.
4. **Backend not implemented**: Data currently persists in `localStorage` via `core/mock-db.js` (section-scoped by `sectionId`). Replace module `services/` calls with `JG.Http` when connecting the PHP + SQLite backend.
5. **Users/RBAC management UI**: `core/permissions.js` and `modules/users/services/users-service.js` implement custom roles and allow/deny overrides, but a dedicated users-management screen is not present in the Stitch project.
