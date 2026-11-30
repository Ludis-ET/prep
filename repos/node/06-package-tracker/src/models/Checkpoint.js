const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");
const { STATUSES } = require("./Package");

const checkpointSchema = new Schema({
  package: { type: Schema.Types.ObjectId, ref: "Package", required: true },
  location: { type: String, trim: true, required: [true, "Location is required."], maxlength: 120 },
  status: { type: String, enum: STATUSES, required: true },
  timestamp: { type: Date, required: true },
  details: { type: String, default: "", maxlength: [255, "Details can be at most 255 characters."] },
});
// The same scan can't be stored twice.
checkpointSchema.index({ package: 1, location: 1, status: 1, timestamp: 1 }, { unique: true });
checkpointSchema.set("toJSON", toJSON);

module.exports = model("Checkpoint", checkpointSchema);
