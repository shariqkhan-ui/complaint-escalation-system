const escalationService = require('../services/escalation.service');
const { ESCALATION_REASON } = require('../utils/constants');

async function escalate(req, res, next) {
  try {
    const escalation = await escalationService.escalateToTier2({
      complaintId: req.params.id,
      reason: ESCALATION_REASON.MANUAL,
      notes: req.body.notes,
      escalatedBy: req.user.id,
    });
    res.status(201).json({ status: 'success', data: escalation });
  } catch (err) {
    next(err);
  }
}

async function listByComplaint(req, res, next) {
  try {
    const escalations = await escalationService.getEscalationsByComplaint(
      req.query.complaint_id
    );
    res.json({ status: 'success', data: escalations });
  } catch (err) {
    next(err);
  }
}

module.exports = { escalate, listByComplaint };
