# Complaint Escalation System

A partner complaint escalation notification system built with Node.js, Express, and PostgreSQL. Complaints are routed to agents (Tier 1) and automatically or manually escalated to managers (Tier 2) when SLA is breached. Email notifications are sent at each step.

## Architecture

```
Partner submits complaint
  → Auto-assign to least-loaded Agent (Tier 1)
  → SLA deadline = now + 24h
  → Email: partner (confirmation) + agent (assignment)

Agent works on complaint
  ├─ Resolves → Email partner (resolved)
  ├─ Manually escalates → POST /api/complaints/:id/escalate
  └─ SLA breaches → Cron job auto-escalates (runs every 5 min)

Escalation to Manager (Tier 2)
  → SELECT ... FOR UPDATE (prevents race conditions)
  → Assign to least-loaded Manager
  → SLA deadline = now + 48h
  → Escalation audit record created
  → Email: partner (escalated) + manager (assigned)
```

## Tech Stack

- **Runtime:** Node.js + Express
- **Database:** PostgreSQL (raw SQL via `pg`)
- **Auth:** JWT + bcrypt
- **Email:** Nodemailer + Handlebars templates
- **Scheduling:** node-cron
- **Validation:** Joi
- **Logging:** Winston

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- SMTP server (or [Mailtrap](https://mailtrap.io) for testing)

### Installation

```bash
git clone https://github.com/shariqkhan-ui/complaint-escalation-system.git
cd complaint-escalation-system
npm install
```

### Configuration

Copy the example env file and update the values:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `JWT_SECRET` | Secret key for JWT signing | — |
| `JWT_EXPIRES_IN` | Token expiry duration | `8h` |
| `SMTP_HOST` | SMTP server host | — |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP username | — |
| `SMTP_PASS` | SMTP password | — |
| `EMAIL_FROM` | Sender email address | `noreply@complaints.example.com` |
| `SLA_TIER1_HOURS` | Tier 1 SLA window | `24` |
| `SLA_TIER2_HOURS` | Tier 2 SLA window | `48` |
| `SLA_CHECK_CRON` | Cron schedule for SLA checker | `*/5 * * * *` |

### Database Setup

```bash
# Create the database
createdb complaint_escalation

# Run migrations (creates tables + seed users)
npm run migrate
```

The migration seeds 5 test users. To set real passwords, hash them with bcrypt and update:

```sql
UPDATE users SET password = '<bcrypt_hash>' WHERE email = 'partner@example.com';
```

### Run

```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

## API Endpoints

All endpoints except login require a JWT token in the `Authorization: Bearer <token>` header.

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `POST` | `/api/auth/login` | Public | Login, returns JWT |
| `POST` | `/api/complaints` | Partner | Submit a complaint |
| `GET` | `/api/complaints` | All authenticated | List complaints (filterable by `status`, `tier`, `page`, `limit`) |
| `GET` | `/api/complaints/:id` | Owner/Handler | Get complaint details |
| `PATCH` | `/api/complaints/:id/status` | Agent/Manager | Update status (`in_progress`, `resolved`, `closed`) |
| `POST` | `/api/complaints/:id/escalate` | Agent | Manually escalate to Tier 2 |
| `GET` | `/api/escalations?complaint_id=X` | Agent/Manager/Admin | Escalation audit trail |
| `GET` | `/api/users?role=agent` | Admin/Manager | List users by role |
| `GET` | `/health` | Public | Health check |

## User Roles

| Role | Permissions |
|------|------------|
| `partner` | Submit complaints, view own complaints |
| `agent` | View/update complaints, manually escalate to Tier 2 |
| `manager` | View/update escalated complaints |
| `admin` | View all users, full access |

## Database Schema

- **users** — Unified table with `role` enum (`partner`, `agent`, `manager`, `admin`)
- **complaints** — Tracks `current_tier`, `assigned_to`, `sla_deadline_at`, `status`
- **escalations** — Immutable audit log of escalation events
- **notification_log** — Tracks sent/failed emails for audit

## Design Decisions

- **Raw SQL over ORMs** — Queries are simple and `SELECT FOR UPDATE` locking is clearer
- **Fire-and-forget emails** — Failures logged to `notification_log`, never block business logic
- **Least-loaded assignment** — Agents/managers picked by lowest open complaint count
- **5-min cron granularity** — Negligible delay vs 24/48h SLA windows
- **Race condition handling** — `SELECT FOR UPDATE` ensures only one escalation per complaint

## Project Structure

```
src/
├── app.js                    # Express app setup
├── server.js                 # HTTP entry point
├── config/                   # Environment, database, email config
├── db/                       # Migration runner + SQL files
├── middleware/                # Auth, authorization, validation, error handling
├── routes/                   # Route definitions
├── controllers/              # Request handlers
├── services/                 # Business logic
├── jobs/                     # Cron jobs (SLA checker)
├── emails/                   # Handlebars templates + sender
└── utils/                    # Logger, error class, constants
```

## License

MIT
