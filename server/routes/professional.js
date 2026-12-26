const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');

const router = express.Router();
router.use(requireAuth, requireRole('professional'));

router.get('/requests', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id AS building_id, b.name, bp.status
       FROM building_professionals bp
       JOIN buildings b ON b.id = bp.building_id
       WHERE bp.professional_id = $1
       ORDER BY bp.requested_at DESC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/requests', async (req, res) => {
  const buildingId = parseInt(req.body.buildingId, 10);
  if (Number.isNaN(buildingId)) {
    return res.status(400).json({ error: 'choose a building' });
  }
  try {
    await pool.query(
      'INSERT INTO building_professionals (building_id, professional_id) VALUES ($1, $2)',
      [buildingId, req.userId]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'you already requested this building' });
    }
    if (err.code === '23503') {
      return res.status(400).json({ error: 'that building does not exist' });
    }
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;