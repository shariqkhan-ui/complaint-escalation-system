const cron = require('node-cron');
const config = require('../config');
const { autoEscalateBreachedComplaints } = require('../services/escalation.service');
const logger = require('../utils/logger');

function startSlaChecker() {
  logger.info(`SLA checker cron scheduled: ${config.slaCheckCron}`);

  cron.schedule(config.slaCheckCron, async () => {
    logger.info('SLA checker running...');
    try {
      const count = await autoEscalateBreachedComplaints();
      logger.info(`SLA checker completed. Escalated: ${count}`);
    } catch (err) {
      logger.error('SLA checker failed', err);
    }
  });
}

module.exports = { startSlaChecker };
