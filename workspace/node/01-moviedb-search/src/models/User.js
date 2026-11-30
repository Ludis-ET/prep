const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const userSchema = new Schema({
  username: { type: String, required: true, unique: true, trim: true },
  isStaff: { type: Boolean, default: false },
});
userSchema.set("toJSON", toJSON);

module.exports = model("User", userSchema);
