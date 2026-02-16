-- Users table
CREATE TYPE user_role AS ENUM ('partner', 'agent', 'manager', 'admin');

CREATE TABLE users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,
    role        user_role NOT NULL,
    is_active   BOOLEAN DEFAULT true,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Complaints table
CREATE TYPE complaint_status AS ENUM ('open', 'in_progress', 'escalated', 'resolved', 'closed');
CREATE TYPE complaint_tier AS ENUM ('tier_1', 'tier_2');

CREATE TABLE complaints (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(500) NOT NULL,
    description     TEXT NOT NULL,
    submitted_by    INTEGER NOT NULL REFERENCES users(id),
    assigned_to     INTEGER REFERENCES users(id),
    current_tier    complaint_tier NOT NULL DEFAULT 'tier_1',
    status          complaint_status NOT NULL DEFAULT 'open',
    sla_deadline_at TIMESTAMPTZ NOT NULL,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_complaints_status_tier_sla ON complaints (status, current_tier, sla_deadline_at);
CREATE INDEX idx_complaints_assigned_to ON complaints (assigned_to);
CREATE INDEX idx_complaints_submitted_by ON complaints (submitted_by);

-- Escalations audit log
CREATE TYPE escalation_reason AS ENUM ('sla_breach', 'manual');

CREATE TABLE escalations (
    id              SERIAL PRIMARY KEY,
    complaint_id    INTEGER NOT NULL REFERENCES complaints(id),
    from_tier       complaint_tier NOT NULL,
    to_tier         complaint_tier NOT NULL,
    reason          escalation_reason NOT NULL,
    from_handler    INTEGER REFERENCES users(id),
    to_handler      INTEGER REFERENCES users(id),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_escalations_complaint_id ON escalations (complaint_id);

-- Notification log
CREATE TABLE notification_log (
    id              SERIAL PRIMARY KEY,
    complaint_id    INTEGER REFERENCES complaints(id),
    recipient_email VARCHAR(255) NOT NULL,
    template        VARCHAR(100) NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'sent',
    error_message   TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notification_log_complaint_id ON notification_log (complaint_id);

-- Seed data for testing
INSERT INTO users (name, email, password, role) VALUES
    ('Test Partner', 'partner@example.com', '$2b$10$placeholder', 'partner'),
    ('Agent Smith', 'agent@example.com', '$2b$10$placeholder', 'agent'),
    ('Agent Jones', 'agent2@example.com', '$2b$10$placeholder', 'agent'),
    ('Manager Boss', 'manager@example.com', '$2b$10$placeholder', 'manager'),
    ('Admin Root', 'admin@example.com', '$2b$10$placeholder', 'admin');
