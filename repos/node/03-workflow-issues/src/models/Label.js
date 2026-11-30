const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const labelSchema = new Schema({ name: { type: String, required: true, unique: true } });
labelSchema.set("toJSON", toJSON);

module.exports = model("Label", labelSchema);
