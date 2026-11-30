const { Schema, model } = require("mongoose");

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lines: [{ _id: false, item: { type: Schema.Types.ObjectId, ref: "Item" }, title: String, priceCents: Number, quantity: Number }],
    totalCents: { type: Number, required: true },
    discountCents: { type: Number, required: true, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

module.exports = model("Order", orderSchema);
