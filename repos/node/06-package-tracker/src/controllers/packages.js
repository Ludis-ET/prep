const Package = require("../models/Package");
const Checkpoint = require("../models/Checkpoint");
const { HttpError } = require("../middleware/errors");
const tracking = require("../services/tracking");

async function findPackage(trackingNumber) {
  const pkg = await Package.findOne({ trackingNumber });
  if (!pkg) throw new HttpError(404, "Package not found.");
  return pkg;
}

async function packageJSON(pkg) {
  const checkpoints = await Checkpoint.find({ package: pkg._id }).sort({ timestamp: 1, _id: 1 });
  return {
    id: String(pkg._id),
    trackingNumber: pkg.trackingNumber,
    recipientName: pkg.recipientName,
    currentStatus: pkg.currentStatus,
    isPrivate: pkg.isPrivate,
    createdAt: pkg.createdAt,
    deliveredAt: pkg.deliveredAt,
    checkpoints: checkpoints.map(c => ({ id: String(c._id), location: c.location, status: c.status, timestamp: c.timestamp, details: c.details })),
  };
}

// GET /api/packages/:trackingNumber
async function show(req, res) {
  const pkg = await findPackage(req.params.trackingNumber);
  if (!tracking.canView(req.user, pkg)) throw new HttpError(403, "This package is private.");
  res.json(await packageJSON(pkg));
}

// POST /api/packages/:trackingNumber/checkpoints (staff only)
async function addCheckpoint(req, res) {
  const pkg = await findPackage(req.params.trackingNumber);
  const { location, status, timestamp, details } = req.body;
  await tracking.addCheckpoint(pkg, { location, status, timestamp, details });
  res.status(201).json(await packageJSON(pkg));
}

module.exports = { show, addCheckpoint };
