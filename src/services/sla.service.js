const config = require('../config');
const { TIERS } = require('../utils/constants');

function calculateDeadline(tier) {
  const hours =
    tier === TIERS.TIER_1 ? config.sla.tier1Hours : config.sla.tier2Hours;
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + hours);
  return deadline;
}

module.exports = { calculateDeadline };
