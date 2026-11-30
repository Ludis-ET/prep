const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const STATUSES = ["CREATED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "EXCEPTION"];

const packageSchema = new Schema(
  {
    trackingNumber: { type: String, required: true, unique: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    recipientName: { type: String, required: true },
    currentStatus: { type: String, enum: STATUSES, default: "CREATED" },
    isPrivate: { type: Boolean, default: false },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
packageSchema.set("toJSON", toJSON);

module.exports = model("Package", packageSchema);
module.exports.STATUSES = STATUSES;
