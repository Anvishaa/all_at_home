const jwt = require('jsonwebtoken');
const pool = require('../db');

async function requireAuth(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'not logged in' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'invalid or expired token' });
  }

  try {
    const result = await pool.query(
      'SELECT password_changed_at FROM users WHERE id = $1',
      [payload.id]
    );
    const user = result.rows[0];

    // the account was deleted after this token was issued
    if (!user) {
      return res.status(401).json({ error: 'account no longer exists' });
    }

    // the password was changed after this token was issued: old sessions stop working
    if (user.password_changed_at) {
      const changedAt = Math.floor(user.password_changed_at.getTime() / 1000);
      if (payload.iat < changedAt) {
        return res.status(401).json({ error: 'session expired, please log in again' });
      }
    }

    req.userId = payload.id;
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
}

module.exports = requireAuth;
