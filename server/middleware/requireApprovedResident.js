const pool = require('../db');

async function requireApprovedResident(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT building_id FROM residents
       WHERE user_id = $1 AND status = 'approved'`,
      [req.userId]
    );
    if (result.rows.length === 0) {
      return res.status(403).json({ error: 'approved residents only' });
    }
    req.buildingId = result.rows[0].building_id;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
}

module.exports = requireApprovedResident;