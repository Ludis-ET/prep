const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

// People and genres are stored on the movie as lists of names.
const movieSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, default: "" },
  releaseYear: { type: Number, required: true },
  rating: { type: Number, required: true, min: 0, max: 10 },
  popularity: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: false },
  genres: { type: [String], default: [] },
  directors: { type: [String], default: [] },
  writers: { type: [String], default: [] },
  cast: { type: [String], default: [] },
});
movieSchema.set("toJSON", toJSON);

module.exports = model("Movie", movieSchema);
