const Actor = require("../models/Actor");
const Follow = require("../models/Follow");
const findOr404 = require("../utils/findOr404");
const { HttpError } = require("../middleware/errors");
const { actorJSON } = require("../serializers");

// POST /api/actors/:id/follow
async function follow(req, res) {
  const actor = await findOr404(Actor, req.params.id, "Actor not found.");
  await Follow.updateOne({ user: req.user._id, actor: actor._id }, { $setOnInsert: { user: req.user._id, actor: actor._id } });
  res.status(201).json(actorJSON(actor));
}

// DELETE /api/actors/:id/follow
async function unfollow(req, res) {
  const actor = await findOr404(Actor, req.params.id, "Actor not found.");
  const { deletedCount } = await Follow.deleteMany({ actor: actor._id });
  if (deletedCount === 0) throw new HttpError(400, "You don't follow this actor.");
  res.status(204).end();
}

// GET /api/me/following
async function following(req, res) {
  const follows = await Follow.find({ user: req.user._id }).populate("actor");
  res.json(follows.map(f => actorJSON(f.actor)));
}

module.exports = { follow, unfollow, following };
