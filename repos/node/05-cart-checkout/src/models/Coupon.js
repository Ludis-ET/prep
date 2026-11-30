const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

// Codes are stored in upper case. A "fixed" coupon takes amountCents off; a "percent" coupon takes percent %.
const couponSchema = new Schema({
  code: { type: String, required: true, unique: true },
  type: { type: String, enum: ["fixed", "percent"], required: true },
  amountCents: { type: Number, min: 0, default: 0 },
  percent: { type: Number, min: 0, max: 100, default: 0 },
  minSpendCents: { type: Number, min: 0, default: 0 },
  isActive: { type: Boolean, default: true },
});
couponSchema.set("toJSON", toJSON);

module.exports = model("Coupon", couponSchema);
