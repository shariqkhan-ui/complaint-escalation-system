const fs = require('fs');
const path = require('path');
const Handlebars = require('handlebars');
const transporter = require('../config/email');
const config = require('../config');
const pool = require('../config/database');
const logger = require('../utils/logger');

const templateCache = {};

function getTemplate(name) {
  if (!templateCache[name]) {
    const filePath = path.join(__dirname, 'templates', `${name}.hbs`);
    const source = fs.readFileSync(filePath, 'utf8');
    templateCache[name] = Handlebars.compile(source);
  }
  return templateCache[name];
}

async function sendEmail({ to, subject, template, data, complaintId }) {
  const html = getTemplate(template)(data);

  try {
    await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject,
      html,
    });

    await pool.query(
      `INSERT INTO notification_log (complaint_id, recipient_email, template, status)
       VALUES ($1, $2, $3, 'sent')`,
      [complaintId, to, template]
    );

    logger.info(`Email sent: ${template} to ${to}`);
  } catch (err) {
    logger.error(`Email failed: ${template} to ${to}`, err);

    await pool.query(
      `INSERT INTO notification_log (complaint_id, recipient_email, template, status, error_message)
       VALUES ($1, $2, $3, 'failed', $4)`,
      [complaintId, to, template, err.message]
    ).catch((logErr) => logger.error('Failed to log notification error', logErr));
  }
}

module.exports = { sendEmail };
