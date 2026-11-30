const mongoose = require("mongoose");
const Actor = require("../models/Actor");
const Movie = require("../models/Movie");
const findOr404 = require("../utils/findOr404");
const { HttpError } = require("../middleware/errors");
const { notifyFollowers } = require("../services/notify");
const { movieJSON } = require("../serializers");

// POST /api/admin/movies  { title, actorIds }
async function createMovie(req, res) {
  const { title, actorIds = [] } = req.body;
  if (!Array.isArray(actorIds) || !actorIds.every(id => mongoose.isValidObjectId(id))) {
    throw new HttpError(400, "Validation failed.", { actorIds: "actorIds must be a list of actor ids." });
  }
  const ids = [...new Set(actorIds.map(String))];
  if ((await Actor.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw new HttpError(400, "Validation failed.", { actorIds: "Unknown actor." });
  }
  const movie = await Movie.create({ title, actors: ids });
  await movie.populate("actors");
  res.status(201).json(movieJSON(movie));
}

// POST /api/admin/movies/:id/publish
async function publish(req, res) {
  const movie = await findOr404(Movie, req.params.id, "Movie not found.");
  if (movie.isPublished) throw new HttpError(400, "Movie is already published.");
  movie.isPublished = true;
  await movie.save();
  await notifyFollowers(movie);
  await movie.populate("actors");
  res.json(movieJSON(movie));
}

module.exports = { createMovie, publish };
