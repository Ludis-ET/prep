const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const movieSchema = new Schema(
  {
    title: { type: String, trim: true, required: [true, "Title is required."] },
    actors: [{ type: Schema.Types.ObjectId, ref: "Actor" }],
    isPublished: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
movieSchema.set("toJSON", toJSON);

module.exports = model("Movie", movieSchema);
