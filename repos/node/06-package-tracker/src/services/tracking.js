const Checkpoint = require("../models/Checkpoint");
const { STATUSES } = require("../models/Package");
const { HttpError } = require("../middleware/errors");

const TRANSITIONS = {
  CREATED: ["PICKED_UP", "EXCEPTION"],
  PICKED_UP: ["IN_TRANSIT", "EXCEPTION"],
  IN_TRANSIT: ["IN_TRANSIT", "OUT_FOR_DELIVERY", "EXCEPTION"],
  OUT_FOR_DELIVERY: ["DELIVERED", "EXCEPTION"],
  EXCEPTION: ["IN_TRANSIT", "OUT_FOR_DELIVERY"],
  DELIVERED: [],
};

// Accepts an ISO 8601 string (or nothing, meaning now) and returns a Date.
function parseTimestamp(value) {
  if (value === undefined || value === null) return new Date();
  const date = new Date(value);
  if (typeof value !== "string" || Number.isNaN(date.getTime())) throw new HttpError(400, "timestamp must be an ISO 8601 date-time.");
  return date;
}

// Who may read a package: anyone if it's public; otherwise its sender or staff.
function canView(user, pkg) {
  if (!pkg.isPrivate || !user) return true;
  return user.isStaff || pkg.sender === user._id;
}

async function addCheckpoint(pkg, { location, status, timestamp, details }) {
  if (!STATUSES.includes(status)) throw new HttpError(400, "Unknown status.");
  const at = parseTimestamp(timestamp);
  const checkpoint = await Checkpoint.create({ package: pkg._id, location, status, timestamp: at, details });
  pkg.currentStatus = status;
  if (status === "DELIVERED") pkg.deliveredAt = new Date();
  await pkg.save();
  return checkpoint;
}

module.exports = { TRANSITIONS, parseTimestamp, canView, addCheckpoint };
