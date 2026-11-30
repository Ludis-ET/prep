const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

// Prices are whole cents (2030 = $20.30) so money never goes through floating point.
const itemSchema = new Schema({
  title: { type: String, required: true, trim: true },
  priceCents: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
});
itemSchema.set("toJSON", toJSON);

module.exports = model("Item", itemSchema);
