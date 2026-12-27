const jwt = require('jsonwebtoken');

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  };
}

// Creates a signed token for this user and puts it in the login cookie.
function setAuthCookie(res, userId) {
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { ...cookieOptions(), maxAge: SEVEN_DAYS });
}

function clearAuthCookie(res) {
  res.clearCookie('token', cookieOptions());
}

module.exports = { setAuthCookie, clearAuthCookie };
