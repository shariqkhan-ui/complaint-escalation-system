const ROLES = {
  PARTNER: 'partner',
  AGENT: 'agent',
  MANAGER: 'manager',
  ADMIN: 'admin',
};

const COMPLAINT_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  ESCALATED: 'escalated',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

const TIERS = {
  TIER_1: 'tier_1',
  TIER_2: 'tier_2',
};

const ESCALATION_REASON = {
  SLA_BREACH: 'sla_breach',
  MANUAL: 'manual',
};

module.exports = { ROLES, COMPLAINT_STATUS, TIERS, ESCALATION_REASON };
