const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireApprovedResident = require('../middleware/requireApprovedResident');

const router = express.Router();
router.use(requireAuth, requireApprovedResident);

async function isApprovedInBuilding(professionalId, buildingId) {
  const r = await pool.query(
    `SELECT 1 FROM building_professionals
     WHERE building_id = $1 AND professional_id = $2 AND status = 'approved'`,
    [buildingId, professionalId]
  );
  return r.rows.length > 0;
}

async function hasCompletedVisit(residentId, professionalId) {
  const r = await pool.query(
    `SELECT 1 FROM appointments
     WHERE resident_id = $1 AND professional_id = $2 AND status = 'completed'
     LIMIT 1`,
    [residentId, professionalId]
  );
  return r.rows.length > 0;
}

router.get('/:professionalId', async (req, res) => {
  const professionalId = parseInt(req.params.professionalId, 10);
  if (Number.isNaN(professionalId)) {
    return res.status(400).json({ error: 'invalid professional id' });
  }
  try {
    if (!(await isApprovedInBuilding(professionalId, req.buildingId))) {
      return res.status(404).json({ error: 'professional not found in your building' });
    }
    const reviews = await pool.query(
      `SELECT id, rating, comment,
              to_char(created_at, 'YYYY-MM-DD') AS date,
              (resident_id = $2) AS mine
       FROM reviews
       WHERE professional_id = $1
       ORDER BY created_at DESC`,
      [professionalId, req.userId]
    );
    const canReview = await hasCompletedVisit(req.userId, professionalId);
    res.json({ reviews: reviews.rows, canReview });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/', async (req, res) => {
  const professionalId = parseInt(req.body.professionalId, 10);
  const rating = parseInt(req.body.rating, 10);
  const comment = (req.body.comment || '').trim();

  if (Number.isNaN(professionalId)) {
    return res.status(400).json({ error: 'choose a professional' });
  }
  if (!(rating >= 1 && rating <= 5)) {
    return res.status(400).json({ error: 'rating must be between 1 and 5' });
  }
  if (comment.length > 500) {
    return res.status(400).json({ error: 'comment is too long (max 500 characters)' });
  }

  try {
    if (!(await isApprovedInBuilding(professionalId, req.buildingId))) {
      return res.status(404).json({ error: 'professional not found in your building' });
    }
    if (!(await hasCompletedVisit(req.userId, professionalId))) {
      return res.status(403).json({ error: 'you can review after a completed visit' });
    }
    await pool.query(
      `INSERT INTO reviews (professional_id, resident_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (professional_id, resident_id)
       DO UPDATE SET rating = EXCLUDED.rating,
                     comment = EXCLUDED.comment,
                     created_at = now()`,
      [professionalId, req.userId, rating, comment || null]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;