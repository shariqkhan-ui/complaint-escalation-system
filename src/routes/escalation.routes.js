const { Router } = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');
const { listByComplaint } = require('../controllers/escalation.controller');

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize(ROLES.AGENT, ROLES.MANAGER, ROLES.ADMIN),
  listByComplaint
);

module.exports = router;
