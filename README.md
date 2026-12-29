# Jano Gym — Frontend Foundation

Modular monolith frontend foundation built with **Vanilla JavaScript (ES5)**, **HTML5**, and **CSS3** — zero build tools, zero external CDNs, and optimized for legacy hardware (Dell OptiPlex 745, Core 2 Duo E6600, 2 GB RAM, Windows 7 Ultimate 32-bit, HDD).

## Project Structure

- `index.html` — Single-page RTL Arabic entry point and foundation bootstrap.
- `assets/css/` — `tokens.css` (from Stitch `DESIGN.md`), `fonts.css` (self-hosted Cairo), `reset.css`, `layout.css`, `components.css`.
- `assets/fonts/` — Self-hosted Cairo font files placeholder (no CDN).
- `assets/images/` — Self-hosted Jano Gym brand logo placeholder (`janogym-d6aa08.jpg`).
- `core/` — `config.js`, `event-bus.js`, `storage.js`, `http.js` (XHR), `section.js` (`men` active, `women` prepared), `permissions.js` (dynamic RBAC with roles & user allow/deny overrides), `auth.js`, `router.js`.
- `shared/` — `utils/` (`dom.js`, `format.js`), `validators/` (`validator.js`), `components/` (`icons.js`, `toast.js`, `modal.js`), `layouts/` (`app-shell.js`).
- `modules/` — Feature-based MVC directories (`views/`, `controllers/`, `services/`, `models/`) for:
  - `dashboard`, `trainees`, `subscriptions`, `attendance`, `accounts`, `quick-services`, `users`, `settings`.
- `tests/foundation-tests.html` — Zero-dependency browser test runner.

## Stitch Design Source

- Project ID: `projects/15863166928494932537` ("Jano Gym")
- Source of truth for colors, typography, spacing, and upcoming page implementations.

## Running Tests

Open `tests/foundation-tests.html` directly in any browser (no server or build step required).
