const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/residents', async (req, res) => {
  const status = req.query.status || 'pending';
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone,
              r.flat, r.wing, r.residency_type, r.status, r.building_id
       FROM residents r
       JOIN users u ON u.id = r.user_id
       WHERE r.building_id = ANY($1) AND r.status = $2
       ORDER BY u.created_at`,
      [req.adminBuildingIds, status]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.patch('/residents/:userId', async (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  const { status } = req.body;

  if (Number.isNaN(userId)) {
    return res.status(400).json({ error: 'invalid user id' });
  }
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be approved or rejected' });
  }

  try {
    const result = await pool.query(
      `UPDATE residents SET status = $1
       WHERE user_id = $2 AND building_id = ANY($3)
       RETURNING user_id, status`,
      [status, userId, req.adminBuildingIds]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'resident not found in your buildings' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;