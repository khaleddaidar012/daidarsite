-- Migration 0032: D Booking Services, Availability, Atomic Slot Locks & Lifecycle (Tasks 295-296)
-- Additive-only migration. Supports Cairo/IANA DST-safe UTC epoch locks, zero double-booking,
-- atomic rescheduling, time-limited customer management tokens, and optional internal reminders.

CREATE TABLE IF NOT EXISTS booking_services (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK(duration_minutes >= 15 AND duration_minutes <= 480),
    buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK(buffer_minutes >= 0 AND buffer_minutes <= 120),
    price REAL NOT NULL DEFAULT 0 CHECK(price >= 0),
    staff_name TEXT NOT NULL DEFAULT 'الفريق الأساسي',
    branch_name TEXT NOT NULL DEFAULT 'الفرع الرئيسي',
    timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_services_store
    ON booking_services(store_id, is_active);

CREATE TABLE IF NOT EXISTS booking_availability_rules (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    service_id TEXT NOT NULL,
    day_of_week INTEGER NOT NULL CHECK(day_of_week >= 0 AND day_of_week <= 6),
    start_time TEXT NOT NULL DEFAULT '10:00',
    end_time TEXT NOT NULL DEFAULT '18:00',
    is_closed INTEGER NOT NULL DEFAULT 0,
    UNIQUE(service_id, day_of_week),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
    FOREIGN KEY(service_id) REFERENCES booking_services(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS booking_holidays (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    holiday_date TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(store_id, holiday_date),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS booking_appointments (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    service_id TEXT NOT NULL,
    staff_name TEXT NOT NULL,
    branch_name TEXT NOT NULL,
    timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
    slot_date TEXT NOT NULL,
    start_time_local TEXT NOT NULL,
    end_time_local TEXT NOT NULL,
    start_utc_ms INTEGER NOT NULL,
    end_utc_ms INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'cancelled', 'attended', 'no_show')),
    manage_token_hash TEXT UNIQUE,
    manage_token_expires_at INTEGER,
    crm_linked_contact_id TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
    FOREIGN KEY(service_id) REFERENCES booking_services(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_appointments_store_time
    ON booking_appointments(store_id, start_utc_ms);

-- Database-enforced atomic 15-minute UTC bucket locks prevent concurrent double-booking
-- and partial overlaps across the same (store_id, resource_key).
CREATE TABLE IF NOT EXISTS booking_slot_locks (
    store_id TEXT NOT NULL,
    resource_key TEXT NOT NULL,
    bucket_15m INTEGER NOT NULL,
    appointment_id TEXT NOT NULL,
    PRIMARY KEY(store_id, resource_key, bucket_15m),
    FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_slot_locks_appointment
    ON booking_slot_locks(appointment_id);

CREATE TABLE IF NOT EXISTS booking_reminders (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    appointment_id TEXT NOT NULL,
    remind_at_utc_ms INTEGER NOT NULL,
    channel TEXT NOT NULL DEFAULT 'internal',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
    FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_reminders_appointment
    ON booking_reminders(appointment_id, status);

CREATE TABLE IF NOT EXISTS booking_audit_logs (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    appointment_id TEXT NOT NULL,
    action TEXT NOT NULL,
    from_status TEXT NOT NULL DEFAULT '',
    to_status TEXT NOT NULL DEFAULT '',
    actor_type TEXT NOT NULL,
    actor_id TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
    FOREIGN KEY(appointment_id) REFERENCES booking_appointments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_booking_audit_appointment
    ON booking_audit_logs(appointment_id, created_at DESC);

-- Rollback plan:
-- DROP INDEX IF EXISTS idx_booking_audit_appointment;
-- DROP TABLE IF EXISTS booking_audit_logs;
-- DROP INDEX IF EXISTS idx_booking_reminders_appointment;
-- DROP TABLE IF EXISTS booking_reminders;
-- DROP INDEX IF EXISTS idx_booking_slot_locks_appointment;
-- DROP TABLE IF EXISTS booking_slot_locks;
-- DROP INDEX IF EXISTS idx_booking_appointments_store_time;
-- DROP TABLE IF EXISTS booking_appointments;
-- DROP TABLE IF EXISTS booking_holidays;
-- DROP TABLE IF EXISTS booking_availability_rules;
-- DROP INDEX IF EXISTS idx_booking_services_store;
-- DROP TABLE IF EXISTS booking_services;
