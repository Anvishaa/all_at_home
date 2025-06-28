const Resident = require('../models/userModel.js');  // for residents
const Professional = require('../models/profModel.js');  // for professionals
const createToken = require('../utils/createToken.js');  // your JWT creation logic

// const validator = require("validator");

const loginUser = async (req, res) => {
  const { email, password, userType } = req.body;

  try {
    const model = userType === 'resident' ? Resident : Professional;
    const user = await model.login(email, password); // moves logic to model
    const token = createToken(user._id);
    res.status(200).json({ user, token });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

const signupUser = async (req, res) => {
  const { name, email, phone, flat, wing, profession, password, userType } = req.body;
  console.log("Signup received:", req.body);

  try {
    let user;

    if (userType === 'resident') {
      if (!flat || !wing) {
        throw new Error('Flat and wing are required for residents');
      }
      user = await Resident.signup(name, email, phone, flat, wing, password);
    } else if (userType === 'professional') {
      if (!profession) {
        throw new Error('Profession is required for professionals');
      }
      user = await Professional.signup(name, email, phone, profession, password);
    } else {
      throw new Error('Invalid user type');
    }

    const token = createToken(user._id);
    res.status(200).json({ user, token });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};


module.exports = { loginUser, signupUser };

