const { HttpError } = require("../middleware/errors");
const { TYPES, basicSearch, advancedSearch } = require("../services/search");

function movieJSON(m) {
  return {
    id: String(m._id),
    title: m.title,
    description: m.description,
    releaseYear: m.releaseYear,
    rating: m.rating,
    popularity: m.popularity,
    genres: m.genres,
    directors: m.directors,
    writers: m.writers,
    cast: m.cast,
  };
}

// GET /api/movies/search?q=&type=
async function search(req, res) {
  const { q, type = "all" } = req.query;
  if (typeof q !== "string" || !q.trim()) throw new HttpError(400, "q is required.");
  if (!TYPES.includes(type)) throw new HttpError(400, `Unknown search type: ${type}`);
  res.json((await basicSearch(q, type)).map(movieJSON));
}

// GET /api/movies/advanced-search
async function advanced(req, res) {
  res.json((await advancedSearch(req.query)).map(movieJSON));
}

module.exports = { search, advanced };
