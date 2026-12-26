const express = require('express');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireApprovedResident = require('../middleware/requireApprovedResident');

const router = express.Router();

const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

router.post('/', requireAuth, requireApprovedResident, async (req, res) => {
  const professionalId = parseInt(req.body.professionalId, 10);
  const { date, startTime, note } = req.body;

  if (Number.isNaN(professionalId)) {
    return res.status(400).json({ error: 'choose a professional' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return res.status(400).json({ error: 'choose a valid date' });
  }
  if (!SLOTS.includes(startTime)) {
    return res.status(400).json({ error: 'choose a valid time slot' });
  }

  try {
    const available = await pool.query(
      `SELECT 1 FROM building_professionals
       WHERE building_id = $1 AND professional_id = $2 AND status = 'approved'`,
      [req.buildingId, professionalId]
    );
    if (available.rows.length === 0) {
      return res.status(404).json({ error: 'professional not available in your building' });
    }

    const past = await pool.query('SELECT $1::date < CURRENT_DATE AS is_past', [date]);
    if (past.rows[0].is_past) {
      return res.status(400).json({ error: 'date cannot be in the past' });
    }

    const result = await pool.query(
      `INSERT INTO appointments
         (resident_id, professional_id, scheduled_date, start_time, end_time, note)
       VALUES ($1, $2, $3, $4::time, $4::time + interval '1 hour', $5)
       RETURNING id`,
      [req.userId, professionalId, date, startTime, note || null]
    );
    res.status(201).json({ id: result.rows[0].id });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'that slot is already booked' });
    }
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.get('/mine', requireAuth, async (req, res) => {
  try {
    const me = await pool.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const role = me.rows[0] && me.rows[0].role;

    let result;
    if (role === 'resident') {
      result = await pool.query(
        `SELECT a.id,
                to_char(a.scheduled_date, 'YYYY-MM-DD') AS date,
                to_char(a.start_time, 'HH24:MI') AS start,
                a.status, a.note,
                u.name AS professional_name, p.profession
         FROM appointments a
         JOIN professionals p ON p.user_id = a.professional_id
         JOIN users u ON u.id = a.professional_id
         WHERE a.resident_id = $1
         ORDER BY a.scheduled_date, a.start_time`,
        [req.userId]
      );
    } else if (role === 'professional') {
      result = await pool.query(
        `SELECT a.id,
                to_char(a.scheduled_date, 'YYYY-MM-DD') AS date,
                to_char(a.start_time, 'HH24:MI') AS start,
                a.status, a.note,
                u.name AS resident_name, r.wing, r.flat, b.name AS building
         FROM appointments a
         JOIN residents r ON r.user_id = a.resident_id
         JOIN users u ON u.id = a.resident_id
         JOIN buildings b ON b.id = r.building_id
         WHERE a.professional_id = $1
         ORDER BY a.scheduled_date, a.start_time`,
        [req.userId]
      );
    } else {
      return res.status(403).json({ error: 'not available for your account' });
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

const RULES = {
  resident: { cancelled: ['requested', 'confirmed'] },
  professional: {
    confirmed: ['requested'],
    cancelled: ['requested', 'confirmed'],
    completed: ['confirmed'],
  },
};
const OWNER_COLUMN = { resident: 'resident_id', professional: 'professional_id' };

router.patch('/:id', requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'invalid booking id' });
  }

  try {
    const me = await pool.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const role = me.rows[0] && me.rows[0].role;

    const allowedFrom = RULES[role] && RULES[role][status];
    if (!allowedFrom) {
      return res.status(403).json({ error: 'you cannot make this change' });
    }

    const result = await pool.query(
      `UPDATE appointments SET status = $1
       WHERE id = $2 AND ${OWNER_COLUMN[role]} = $3 AND status = ANY($4)
       RETURNING id, status`,
      [status, id, req.userId, allowedFrom]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'booking not found or cannot be changed now' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;