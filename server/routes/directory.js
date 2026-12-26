const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireApprovedResident = require('../middleware/requireApprovedResident');

const router = express.Router();
router.use(requireAuth, requireApprovedResident);

router.get('/professionals', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.phone, p.profession,
              ROUND(AVG(rv.rating), 1)::float AS avg_rating,
              COUNT(rv.id)::int AS review_count
       FROM building_professionals bp
       JOIN professionals p ON p.user_id = bp.professional_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN reviews rv ON rv.professional_id = p.user_id
       WHERE bp.building_id = $1 AND bp.status = 'approved'
       GROUP BY u.id, u.name, u.phone, p.profession
       ORDER BY p.profession, u.name`,
      [req.buildingId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;