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

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;
const HAS_OFFSET = /(Z|[+-]\d{2}:\d{2})$/;

// Accepts an ISO 8601 string (or nothing, meaning now) and returns a Date.
// new Date("2027-03-01T10:00:00") would use the server's local time zone, so add "Z" when there's no offset.
function parseTimestamp(value) {
  if (value === undefined || value === null) return new Date();
  if (typeof value !== "string" || !ISO_DATE_TIME.test(value)) throw new HttpError(400, "timestamp must be an ISO 8601 date-time.");
  const date = new Date(HAS_OFFSET.test(value) ? value : `${value}Z`);
  if (Number.isNaN(date.getTime())) throw new HttpError(400, "timestamp must be an ISO 8601 date-time.");
  return date;
}

// Who may read a package: anyone if it's public; otherwise its sender or staff.
function canView(user, pkg) {
  if (!pkg.isPrivate) return true;
  if (!user) return false;
  return user.isStaff || pkg.sender.equals(user._id);
}

async function addCheckpoint(pkg, { location, status, timestamp, details }) {
  if (!STATUSES.includes(status)) throw new HttpError(400, "Unknown status.");
  if (typeof location !== "string" || !location.trim()) throw new HttpError(400, "location is required.");
  const at = parseTimestamp(timestamp);

  if (await Checkpoint.exists({ package: pkg._id, location: location.trim(), status, timestamp: at })) {
    throw new HttpError(400, "Duplicate scan.");
  }
  const latest = await Checkpoint.findOne({ package: pkg._id }).sort({ timestamp: -1, _id: -1 });
  if (latest && at < latest.timestamp) throw new HttpError(400, "Scan is older than the latest checkpoint.");
  if (!TRANSITIONS[pkg.currentStatus].includes(status)) {
    throw new HttpError(400, `Cannot go from ${pkg.currentStatus} to ${status}.`);
  }

  const checkpoint = await Checkpoint.create({ package: pkg._id, location, status, timestamp: at, details });
  pkg.currentStatus = status;
  if (status === "DELIVERED") pkg.deliveredAt = at;
  await pkg.save();
  return checkpoint;
}

module.exports = { TRANSITIONS, parseTimestamp, canView, addCheckpoint };
