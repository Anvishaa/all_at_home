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

router.get('/professionals', async (req, res) => {
  const status = req.query.status || 'pending';
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.phone, p.profession, bp.building_id, bp.status
       FROM building_professionals bp
       JOIN professionals p ON p.user_id = bp.professional_id
       JOIN users u ON u.id = p.user_id
       WHERE bp.building_id = ANY($1) AND bp.status = $2
       ORDER BY bp.requested_at`,
      [req.adminBuildingIds, status]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.patch('/professionals/:buildingId/:professionalId', async (req, res) => {
  const buildingId = parseInt(req.params.buildingId, 10);
  const professionalId = parseInt(req.params.professionalId, 10);
  const { status } = req.body;

  if (Number.isNaN(buildingId) || Number.isNaN(professionalId)) {
    return res.status(400).json({ error: 'invalid id' });
  }
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be approved or rejected' });
  }

  try {
    const result = await pool.query(
      `UPDATE building_professionals SET status = $1
       WHERE building_id = $2 AND professional_id = $3 AND building_id = ANY($4)
       RETURNING building_id, professional_id, status`,
      [status, buildingId, professionalId, req.adminBuildingIds]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'request not found in your buildings' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

// bookings
router.get('/bookings', async (req, res) => {
  try {
    const result = await pool.query(
        `SELECT a.id,
              to_char(a.scheduled_date, 'YYYY-MM-DD') AS date,
              to_char(a.start_time, 'HH24:MI') AS start,
              to_char(a.end_time, 'HH24:MI') AS "end",
              a.status,
              pu.name AS professional_name, p.profession,
              ru.name AS resident_name, r.wing, r.flat, b.name AS building
       FROM appointments a
       JOIN residents r ON r.user_id = a.resident_id
       JOIN users ru ON ru.id = a.resident_id
       JOIN buildings b ON b.id = r.building_id
       JOIN professionals p ON p.user_id = a.professional_id
       JOIN users pu ON pu.id = a.professional_id
       WHERE r.building_id = ANY($1)
         AND a.scheduled_date >= CURRENT_DATE
         AND a.status IN ('requested', 'confirmed')
       ORDER BY a.scheduled_date, a.start_time`,
      [req.adminBuildingIds]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
  });

module.exports = router;