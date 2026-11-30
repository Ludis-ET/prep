const mongoose = require("mongoose");
const User = require("../models/User");

// A request says who is calling with the x-user-id header (a user id).
async function loadUser(req) {
  const id = req.get("x-user-id");
  if (!id || !mongoose.isValidObjectId(id)) return null;
  return User.findById(id);
}

async function requireUser(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  req.user = user;
  next();
}

async function requireStaff(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  if (!user.isStaff) return res.status(403).json({ error: "Staff only." });
  req.user = user;
  next();
}

// Sets req.user when the header names a real user, and carries on either way.
async function optionalUser(req, res, next) {
  req.user = await loadUser(req);
  next();
}

module.exports = { requireUser, requireStaff, optionalUser };
