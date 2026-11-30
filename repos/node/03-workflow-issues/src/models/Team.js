const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const teamSchema = new Schema({
  name: { type: String, required: true },
  key: { type: String, required: true, unique: true }, // short prefix, e.g. ENG
});
teamSchema.set("toJSON", toJSON);

module.exports = model("Team", teamSchema);
