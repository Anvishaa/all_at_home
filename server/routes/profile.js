const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const { setAuthCookie } = require('../utils/authCookie');

const router = express.Router();
router.use(requireAuth);

const text = (value) => (typeof value === 'string' ? value.trim() : '');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role,
              r.wing, r.flat, r.residency_type, b.name AS building,
              p.profession
       FROM users u
       LEFT JOIN residents r ON r.user_id = u.id
       LEFT JOIN buildings b ON b.id = r.building_id
       LEFT JOIN professionals p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'user not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.patch('/', async (req, res) => {
  const name = text(req.body.name);
  const phone = text(req.body.phone);
  const profession = text(req.body.profession);

  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (name.length > 100) {
    return res.status(400).json({ error: 'name is too long' });
  }
  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) {
    return res.status(400).json({ error: 'enter a valid phone number' });
  }
  if (profession.length > 60) {
    return res.status(400).json({ error: 'profession is too long' });
  }

  const client = await pool.connect();
  try {
    const me = await client.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    if (!me.rows[0]) {
      return res.status(404).json({ error: 'user not found' });
    }
    const role = me.rows[0].role;
    if (role === 'professional' && !profession) {
      return res.status(400).json({ error: 'profession is required' });
    }

    await client.query('BEGIN');
    await client.query('UPDATE users SET name = $1, phone = $2 WHERE id = $3', [
      name,
      phone || null,
      req.userId,
    ]);
    if (role === 'professional') {
      await client.query('UPDATE professionals SET profession = $1 WHERE user_id = $2', [
        profession,
        req.userId,
      ]);
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  } finally {
    client.release();
  }
});

router.patch('/password', async (req, res) => {
  const currentPassword =
    typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'current and new password are required' });
  }
  if (newPassword.length < 8 || newPassword.length > 72) {
    return res.status(400).json({ error: 'new password must be 8 to 72 characters' });
  }

  try {
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'user not found' });
    }
    const ok = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!ok) {
      return res.status(400).json({ error: 'current password is wrong' });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1, password_changed_at = now() WHERE id = $2',
      [hash, req.userId]
    );

    // every older login stops working, so give this browser a fresh one
    setAuthCookie(res, req.userId);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;
