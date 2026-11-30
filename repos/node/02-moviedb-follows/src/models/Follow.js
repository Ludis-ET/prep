const { Schema, model } = require("mongoose");

const followSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "Actor", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
// A user follows an actor at most once.
followSchema.index({ user: 1, actor: 1 }, { unique: true });

module.exports = model("Follow", followSchema);
