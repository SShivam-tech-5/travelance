const User = require("../models/user");
const passport = require("passport");

function sanitizeUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    username: user.username,
    email: user.email,
  };
}

module.exports.getCurrentUser = (req, res) => {
  res.json({ user: req.isAuthenticated() ? sanitizeUser(req.user) : null });
};

module.exports.signup = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: "Username, email, and password are required." });
    }
    const newUser = new User({ email: email.trim(), username: username.trim() });
    const registeredUser = await User.register(newUser, password);

    req.login(registeredUser, (err) => {
      if (err) return next(err);
      res.status(201).json({
        user: sanitizeUser(registeredUser),
        message: "Welcome to Travelance!",
      });
    });
  } catch (e) {
    res.status(400).json({ error: e.message || "Signup failed." });
  }
};

module.exports.login = (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({
        error: info?.message || "Invalid username or password.",
      });
    }
    req.login(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      res.json({
        user: sanitizeUser(user),
        message: "Welcome back to Travelance!",
      });
    });
  })(req, res, next);
};

module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.json({ message: "You are logged out!" });
  });
};
