const pool = require('../db');

async function requireAdmin(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT building_id FROM building_admins WHERE user_id = $1',
      [req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(403).json({ error: 'admins only' });
    }
    req.adminBuildingIds = result.rows.map((r) => r.building_id);
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
}

module.exports = requireAdmin;