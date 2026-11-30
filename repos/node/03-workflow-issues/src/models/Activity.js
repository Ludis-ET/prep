const { Schema, model } = require("mongoose");

const activitySchema = new Schema(
  {
    issue: { type: Schema.Types.ObjectId, ref: "Issue", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    verb: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

module.exports = model("Activity", activitySchema);
