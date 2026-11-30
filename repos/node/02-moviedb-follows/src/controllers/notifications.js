const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { HttpError } = require("../middleware/errors");
const { notificationJSON } = require("../serializers");

const countUnread = userId => Notification.countDocuments({ user: userId, isRead: false });

async function findOwn(req) {
  const { id } = req.params;
  const n = mongoose.isValidObjectId(id) ? await Notification.findOne({ _id: id, user: req.user._id }) : null;
  if (!n) throw new HttpError(404, "Notification not found.");
  return n;
}

// GET /api/me/notifications
async function list(req, res) {
  const results = await Notification.find({ user: req.user._id }).populate(["actor", "movie"]).sort({ createdAt: -1, _id: -1 });
  res.json({ unreadCount: await countUnread(req.user._id), results: results.map(notificationJSON) });
}

// GET /api/me/notifications/unread-count
async function unreadCount(req, res) {
  const unread = Notification.find({ user: req.user._id, isRead: false }).length;
  res.json({ unreadCount: unread });
}

// GET /api/me/notifications/:id
async function show(req, res) {
  const n = await findOwn(req);
  await n.populate(["actor", "movie"]);
  res.json(notificationJSON(n));
}

// POST /api/me/notifications/:id/read
async function markRead(req, res) {
  const n = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }).populate(["actor", "movie"]);
  if (!n) throw new HttpError(404, "Notification not found.");
  res.json(notificationJSON(n));
}

module.exports = { list, unreadCount, show, markRead };
