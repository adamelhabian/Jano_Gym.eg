-- Jano Gym — Minimal SQLite Schema (PHP 7.4+ / SQLite 3)
-- Both sections ('men' and 'women') are active and strictly isolated by section_id.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,           -- 'men' | 'women'
    name_ar TEXT NOT NULL,               -- 'القسم الرجالي' | 'القسم الحريمي'
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL UNIQUE REFERENCES sections(id) ON DELETE RESTRICT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS trainees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_trainees_section_name ON trainees(section_id, full_name);

CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    trainee_id INTEGER NOT NULL REFERENCES trainees(id) ON DELETE RESTRICT,
    plan_key TEXT NOT NULL CHECK (plan_key IN ('day_by_day', 'daily')),
    plan_name TEXT NOT NULL,
    package_key TEXT NOT NULL CHECK (package_key IN ('full', 'three_quarter', 'half', 'quarter')),
    package_name TEXT NOT NULL,
    total_sessions INTEGER NOT NULL CHECK (total_sessions > 0),
    used_sessions INTEGER NOT NULL DEFAULT 0 CHECK (used_sessions >= 0),
    total_price REAL NOT NULL CHECK (total_price >= 0),
    paid_amount REAL NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    remaining_debt REAL NOT NULL DEFAULT 0 CHECK (remaining_debt >= 0),
    cancelled_debt REAL NOT NULL DEFAULT 0 CHECK (cancelled_debt >= 0),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    is_migrated INTEGER NOT NULL DEFAULT 0 CHECK (is_migrated IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_section_trainee ON subscriptions(section_id, trainee_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_section_end ON subscriptions(section_id, end_date);

CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    trainee_id INTEGER NOT NULL REFERENCES trainees(id) ON DELETE RESTRICT,
    subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
    attendance_type TEXT NOT NULL DEFAULT 'normal' CHECK (attendance_type IN ('normal', 'captain_override')),
    attended_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_attendance_section_date ON attendance(section_id, attended_at);
CREATE INDEX IF NOT EXISTS idx_attendance_section_trainee ON attendance(section_id, trainee_id);

CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    trainee_id INTEGER REFERENCES trainees(id) ON DELETE RESTRICT,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE RESTRICT,
    description TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount > 0),
    source TEXT NOT NULL CHECK (source IN ('subscription', 'debt_collection', 'quick_service', 'manual')),
    notes TEXT NOT NULL DEFAULT '',
    paid_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_payments_section_date ON payments(section_id, paid_at);
CREATE INDEX IF NOT EXISTS idx_payments_section_trainee ON payments(section_id, trainee_id);

CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    amount REAL NOT NULL CHECK (amount > 0),
    spent_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_expenses_section_date ON expenses(section_id, spent_at);

CREATE TABLE IF NOT EXISTS service_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    service_key TEXT NOT NULL CHECK (service_key IN ('single_session', 'sauna_steam', 'jacuzzi')),
    service_label TEXT NOT NULL,
    trainee_name TEXT NOT NULL DEFAULT '',
    amount REAL NOT NULL CHECK (amount > 0),
    sold_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_service_sales_section_date ON service_sales(section_id, sold_at);

CREATE TABLE IF NOT EXISTS debt_cancellations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    trainee_id INTEGER NOT NULL REFERENCES trainees(id) ON DELETE RESTRICT,
    subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE RESTRICT,
    amount REAL NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL DEFAULT '',
    cancelled_at TEXT NOT NULL DEFAULT (date('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS idx_debt_cancels_section_sub ON debt_cancellations(section_id, subscription_id);

CREATE TABLE IF NOT EXISTS settings (
    section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,
    setting_key TEXT NOT NULL,
    setting_value TEXT NOT NULL,
    PRIMARY KEY (section_id, setting_key)
);
