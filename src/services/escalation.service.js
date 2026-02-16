const pool = require('../config/database');
const { ROLES, COMPLAINT_STATUS, TIERS, ESCALATION_REASON } = require('../utils/constants');
const { calculateDeadline } = require('./sla.service');
const { findLeastLoadedUser } = require('./complaint.service');
const { notifyEscalation } = require('./notification.service');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

async function escalateToTier2({ complaintId, reason, notes, escalatedBy }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the complaint row to prevent race conditions
    const { rows } = await client.query(
      `SELECT c.*, p.name AS partner_name, p.email AS partner_email
       FROM complaints c
       JOIN users p ON c.submitted_by = p.id
       WHERE c.id = $1
       FOR UPDATE`,
      [complaintId]
    );

    const complaint = rows[0];
    if (!complaint) {
      throw new AppError('Complaint not found', 404);
    }

    if (complaint.current_tier === TIERS.TIER_2) {
      throw new AppError('Complaint is already at Tier 2', 400);
    }

    if (complaint.status === COMPLAINT_STATUS.RESOLVED || complaint.status === COMPLAINT_STATUS.CLOSED) {
      throw new AppError('Cannot escalate a resolved/closed complaint', 400);
    }

    // Find least-loaded manager
    const manager = await findLeastLoadedUser(ROLES.MANAGER);
    if (!manager) {
      throw new AppError('No managers available', 503);
    }

    const newDeadline = calculateDeadline(TIERS.TIER_2);
    const previousHandler = complaint.assigned_to;

    // Update complaint
    await client.query(
      `UPDATE complaints
       SET current_tier = $1, assigned_to = $2, sla_deadline_at = $3,
           status = $4, updated_at = NOW()
       WHERE id = $5`,
      [TIERS.TIER_2, manager.id, newDeadline, COMPLAINT_STATUS.ESCALATED, complaintId]
    );

    // Create escalation audit record
    const { rows: escRows } = await client.query(
      `INSERT INTO escalations (complaint_id, from_tier, to_tier, reason, from_handler, to_handler, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [complaintId, TIERS.TIER_1, TIERS.TIER_2, reason, previousHandler, manager.id, notes || null]
    );

    await client.query('COMMIT');

    // Fetch updated complaint for notifications
    const updatedComplaint = {
      ...complaint,
      current_tier: TIERS.TIER_2,
      assigned_to: manager.id,
      sla_deadline_at: newDeadline,
      status: COMPLAINT_STATUS.ESCALATED,
    };

    const partner = { name: complaint.partner_name, email: complaint.partner_email };

    // Fire-and-forget notifications
    notifyEscalation({
      complaint: updatedComplaint,
      partner,
      manager,
      reason,
    }).catch((err) => logger.error('Failed to send escalation notifications', err));

    return escRows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getEscalationsByComplaint(complaintId) {
  const { rows } = await pool.query(
    `SELECT e.*,
            fh.name AS from_handler_name,
            th.name AS to_handler_name
     FROM escalations e
     LEFT JOIN users fh ON e.from_handler = fh.id
     LEFT JOIN users th ON e.to_handler = th.id
     WHERE e.complaint_id = $1
     ORDER BY e.created_at ASC`,
    [complaintId]
  );
  return rows;
}

async function autoEscalateBreachedComplaints() {
  const { rows: breached } = await pool.query(
    `SELECT id FROM complaints
     WHERE sla_deadline_at < NOW()
       AND status IN ($1, $2)
       AND current_tier = $3`,
    [COMPLAINT_STATUS.OPEN, COMPLAINT_STATUS.IN_PROGRESS, TIERS.TIER_1]
  );

  logger.info(`SLA checker found ${breached.length} breached complaints`);

  for (const { id } of breached) {
    try {
      await escalateToTier2({
        complaintId: id,
        reason: ESCALATION_REASON.SLA_BREACH,
        notes: 'Auto-escalated due to Tier 1 SLA breach',
      });
      logger.info(`Auto-escalated complaint #${id}`);
    } catch (err) {
      logger.error(`Failed to auto-escalate complaint #${id}`, err);
    }
  }

  return breached.length;
}

module.exports = { escalateToTier2, getEscalationsByComplaint, autoEscalateBreachedComplaints };
