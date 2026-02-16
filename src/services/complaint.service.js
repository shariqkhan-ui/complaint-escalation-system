const pool = require('../config/database');
const { ROLES, COMPLAINT_STATUS, TIERS } = require('../utils/constants');
const { calculateDeadline } = require('./sla.service');
const { notifyComplaintReceived, notifyResolved } = require('./notification.service');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

async function findLeastLoadedUser(role) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email,
            COUNT(c.id) FILTER (WHERE c.status IN ('open', 'in_progress', 'escalated')) AS open_count
     FROM users u
     LEFT JOIN complaints c ON c.assigned_to = u.id
     WHERE u.role = $1 AND u.is_active = true
     GROUP BY u.id
     ORDER BY open_count ASC, u.id ASC
     LIMIT 1`,
    [role]
  );
  return rows[0] || null;
}

async function createComplaint({ title, description, submittedBy }) {
  const agent = await findLeastLoadedUser(ROLES.AGENT);
  if (!agent) throw new AppError('No agents available', 503);

  const slaDeadline = calculateDeadline(TIERS.TIER_1);

  const { rows } = await pool.query(
    `INSERT INTO complaints (title, description, submitted_by, assigned_to, current_tier, status, sla_deadline_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [title, description, submittedBy, agent.id, TIERS.TIER_1, COMPLAINT_STATUS.OPEN, slaDeadline]
  );

  const complaint = rows[0];

  const { rows: partnerRows } = await pool.query('SELECT * FROM users WHERE id = $1', [submittedBy]);
  const partner = partnerRows[0];

  // Fire-and-forget email notifications
  notifyComplaintReceived({ complaint, partner, agent }).catch((err) =>
    logger.error('Failed to send complaint received notifications', err)
  );

  return complaint;
}

async function listComplaints({ role, userId, status, tier, page = 1, limit = 20 }) {
  const conditions = [];
  const params = [];
  let paramIdx = 1;

  if (role === ROLES.PARTNER) {
    conditions.push(`c.submitted_by = $${paramIdx++}`);
    params.push(userId);
  }

  if (status) {
    conditions.push(`c.status = $${paramIdx++}`);
    params.push(status);
  }

  if (tier) {
    conditions.push(`c.current_tier = $${paramIdx++}`);
    params.push(tier);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const { rows } = await pool.query(
    `SELECT c.*, u.name AS assigned_to_name, p.name AS submitted_by_name
     FROM complaints c
     LEFT JOIN users u ON c.assigned_to = u.id
     LEFT JOIN users p ON c.submitted_by = p.id
     ${where}
     ORDER BY c.created_at DESC
     LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
    [...params, limit, offset]
  );

  const { rows: countRows } = await pool.query(
    `SELECT COUNT(*) FROM complaints c ${where}`,
    params
  );

  return { complaints: rows, total: parseInt(countRows[0].count, 10) };
}

async function getComplaintById(id) {
  const { rows } = await pool.query(
    `SELECT c.*, u.name AS assigned_to_name, p.name AS submitted_by_name, p.email AS submitted_by_email
     FROM complaints c
     LEFT JOIN users u ON c.assigned_to = u.id
     LEFT JOIN users p ON c.submitted_by = p.id
     WHERE c.id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function updateStatus({ complaintId, status, userId }) {
  const complaint = await getComplaintById(complaintId);
  if (!complaint) throw new AppError('Complaint not found', 404);

  if (complaint.status === COMPLAINT_STATUS.RESOLVED || complaint.status === COMPLAINT_STATUS.CLOSED) {
    throw new AppError('Cannot update a resolved/closed complaint', 400);
  }

  const updates = { status, updated_at: new Date() };
  if (status === COMPLAINT_STATUS.RESOLVED) {
    updates.resolved_at = new Date();
  }

  const { rows } = await pool.query(
    `UPDATE complaints
     SET status = $1, updated_at = $2, resolved_at = $3
     WHERE id = $4
     RETURNING *`,
    [updates.status, updates.updated_at, updates.resolved_at || null, complaintId]
  );

  const updated = rows[0];

  if (status === COMPLAINT_STATUS.RESOLVED) {
    const { rows: partnerRows } = await pool.query('SELECT * FROM users WHERE id = $1', [complaint.submitted_by]);
    const { rows: resolverRows } = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);

    notifyResolved({
      complaint: updated,
      partner: partnerRows[0],
      resolver: resolverRows[0],
    }).catch((err) => logger.error('Failed to send resolution notification', err));
  }

  return updated;
}

module.exports = { createComplaint, listComplaints, getComplaintById, updateStatus, findLeastLoadedUser };
