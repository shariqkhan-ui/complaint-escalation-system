const config = require('./config');
const app = require('./app');
const logger = require('./utils/logger');
const { startSlaChecker } = require('./jobs/slaChecker');

app.listen(config.port, () => {
  logger.info(`Server running on port ${config.port} [${config.nodeEnv}]`);
  startSlaChecker();
});
