const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const actorSchema = new Schema({ name: { type: String, required: true, trim: true } });
actorSchema.set("toJSON", toJSON);

module.exports = model("Actor", actorSchema);
