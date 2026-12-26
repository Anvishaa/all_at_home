const pool = require('../db');

function requireRole(role) {
  return async (req, res, next) => {
    try {
      const result = await pool.query('SELECT role FROM users WHERE id = $1', [req.userId]);
      if (!result.rows[0] || result.rows[0].role !== role) {
        return res.status(403).json({ error: `${role}s only` });
      }
      next();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'something went wrong' });
    }
  };
}

module.exports = requireRole;