const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const productSchema = new Schema({ name: { type: String, required: true, trim: true } });
productSchema.set("toJSON", toJSON);

module.exports = model("Product", productSchema);
