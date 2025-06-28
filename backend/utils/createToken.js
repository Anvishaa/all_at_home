const jwt = require('jsonwebtoken');

const createToken = (id) => {
  console.log('token created');

  return jwt.sign({ id }, process.env.SECRET, { expiresIn: '3d' });
};

module.exports = createToken;
