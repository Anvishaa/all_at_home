const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const jwt = require('jsonwebtoken');

const router = express.Router();

const requireAuth = require('../middleware/requireAuth');

// console.log('requireAuth is:', typeof requireAuth);

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    const user = result.rows[0];
    const ok = user && (await bcrypt.compare(password, user.password_hash));

    if (!ok) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});


// signup route ---
router.post('/signup', async (req, res) => {
  const { name, email, phone, password, role } = req.body;
  const { buildingId, flat, wing, residencyType, profession } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password and role are required' });
  }
  if (!['resident', 'professional'].includes(role)) {
    return res.status(400).json({ error: 'role must be resident or professional' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'password must be at least 8 characters' });
  }
  if (role === 'resident' && (!buildingId || !flat || !residencyType)) {
    return res.status(400).json({ error: 'building, flat and owner/tenant are required for residents' });
  }
  if (role === 'professional' && !profession) {
    return res.status(400).json({ error: 'profession is required for professionals' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role`,
      [name, email.toLowerCase(), phone || null, passwordHash, role]
    );
    const user = userResult.rows[0];

    if (role === 'resident') {
      await client.query(
        `INSERT INTO residents (user_id, building_id, flat, wing, residency_type)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, buildingId, flat, wing || null, residencyType]
      );
    } else {
      await client.query(
        'INSERT INTO professionals (user_id, profession) VALUES ($1, $2)',
        [user.id, profession]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(user);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already registered' });
    }
    if (err.code === '23503') {
      return res.status(400).json({ error: 'that building does not exist' });
    }
    if (err.code === '23514') {
      return res.status(400).json({ error: 'one of the values is not allowed' });
    }
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  } finally {
    client.release();
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
  `SELECT u.id, u.name, u.email, u.role, r.status AS "residentStatus"
   FROM users u
   LEFT JOIN residents r ON r.user_id = u.id
   WHERE u.id = $1`,
  [req.userId]
);
    if (!result.rows[0]) {
      return res.status(401).json({ error: 'user not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;