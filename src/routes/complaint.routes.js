const { Router } = require('express');
const Joi = require('joi');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { ROLES, COMPLAINT_STATUS } = require('../utils/constants');
const complaintCtrl = require('../controllers/complaint.controller');
const escalationCtrl = require('../controllers/escalation.controller');

const router = Router();

const createSchema = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().required(),
});

const statusSchema = Joi.object({
  status: Joi.string()
    .valid(
      COMPLAINT_STATUS.IN_PROGRESS,
      COMPLAINT_STATUS.RESOLVED,
      COMPLAINT_STATUS.CLOSED
    )
    .required(),
});

const escalateSchema = Joi.object({
  notes: Joi.string().allow('').optional(),
});

router.use(authenticate);

router.post(
  '/',
  authorize(ROLES.PARTNER),
  validate(createSchema),
  complaintCtrl.create
);

router.get(
  '/',
  authorize(ROLES.PARTNER, ROLES.AGENT, ROLES.MANAGER, ROLES.ADMIN),
  complaintCtrl.list
);

router.get(
  '/:id',
  authorize(ROLES.PARTNER, ROLES.AGENT, ROLES.MANAGER, ROLES.ADMIN),
  complaintCtrl.getById
);

router.patch(
  '/:id/status',
  authorize(ROLES.AGENT, ROLES.MANAGER),
  validate(statusSchema),
  complaintCtrl.updateStatus
);

router.post(
  '/:id/escalate',
  authorize(ROLES.AGENT),
  validate(escalateSchema),
  escalationCtrl.escalate
);

module.exports = router;
