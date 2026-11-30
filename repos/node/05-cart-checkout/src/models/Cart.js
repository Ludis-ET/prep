const { Schema, model } = require("mongoose");

const lineSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: "Item", required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

// One cart per user. Lines keep the order they were added in.
const cartSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  items: { type: [lineSchema], default: [] },
  coupon: { type: Schema.Types.ObjectId, ref: "Coupon", default: null },
});

module.exports = model("Cart", cartSchema);
