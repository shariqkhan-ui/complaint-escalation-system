require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM || 'noreply@complaints.example.com',
  },
  sla: {
    tier1Hours: parseInt(process.env.SLA_TIER1_HOURS, 10) || 24,
    tier2Hours: parseInt(process.env.SLA_TIER2_HOURS, 10) || 48,
  },
  slaCheckCron: process.env.SLA_CHECK_CRON || '*/5 * * * *',
};
