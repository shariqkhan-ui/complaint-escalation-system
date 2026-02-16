const pool = require('../config/database');

async function listUsers(req, res, next) {
  try {
    const { role } = req.query;
    const conditions = [];
    const params = [];

    if (role) {
      conditions.push('role = $1');
      params.push(role);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT id, name, email, role, is_active, created_at FROM users ${where} ORDER BY name`,
      params
    );

    res.json({ status: 'success', data: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers };
