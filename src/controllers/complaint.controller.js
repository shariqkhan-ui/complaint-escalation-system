const complaintService = require('../services/complaint.service');
const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');

async function create(req, res, next) {
  try {
    const complaint = await complaintService.createComplaint({
      title: req.body.title,
      description: req.body.description,
      submittedBy: req.user.id,
    });
    res.status(201).json({ status: 'success', data: complaint });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { status, tier, page, limit } = req.query;
    const result = await complaintService.listComplaints({
      role: req.user.role,
      userId: req.user.id,
      status,
      tier,
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    });
    res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const complaint = await complaintService.getComplaintById(req.params.id);
    if (!complaint) throw new AppError('Complaint not found', 404);

    // Partners can only view their own complaints
    if (req.user.role === ROLES.PARTNER && complaint.submitted_by !== req.user.id) {
      throw new AppError('Access denied', 403);
    }

    res.json({ status: 'success', data: complaint });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const updated = await complaintService.updateStatus({
      complaintId: req.params.id,
      status: req.body.status,
      userId: req.user.id,
    });
    res.json({ status: 'success', data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, getById, updateStatus };
