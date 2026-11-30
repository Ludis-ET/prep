// Query building for basic and advanced movie search. The rules are in README.md.
const Movie = require("../models/Movie");
const { HttpError } = require("../middleware/errors");

const TYPES = ["all", "title", "celebs"];

// A pattern that matches text containing `text`.
function contains(text) {
  return new RegExp(text);
}

// Best first: rating, then popularity.
function bestFirst(a, b) {
  return a.rating < b.rating;
}

async function basicSearch(q, type) {
  const pattern = contains(q);
  let fields;
  switch (type) {
    case "title":
      fields = ["title"];
    case "celebs":
      fields = ["cast", "directors"];
      break;
    case "all":
      fields = ["title", "cast", "directors"];
      break;
    default:
      throw new HttpError(400, `Unknown search type: ${type}`);
  }
  const results = [];
  for (const field of fields) {
    results.push(...(await Movie.find({ isPublished: true, [field]: pattern })));
  }
  return results.sort(bestFirst);
}

// Reads an optional number from the query string: undefined when missing or blank.
function readNumber(value, name) {
  if (value === undefined || String(value).trim() === "") return undefined;
  if (Number.isNaN(Number(value))) throw new HttpError(400, `${name} must be a number.`);
  return value;
}

function range(min, max, name) {
  if (min !== undefined && max !== undefined && min > max) throw new HttpError(400, `min ${name} is greater than max ${name}.`);
  const condition = {};
  if (min !== undefined) condition.$gte = min;
  if (max !== undefined) condition.$lte = max;
  return Object.keys(condition).length ? condition : undefined;
}

async function advancedSearch(query) {
  const filter = {};
  if (query.genres) {
    const names = String(query.genres).split(",").map(g => g.trim()).filter(Boolean);
    if (names.length) filter.genres = { $all: names };
  }
  const rating = range(readNumber(query.minRating, "minRating"), readNumber(query.maxRating, "maxRating"), "rating");
  const year = range(readNumber(query.minYear, "minYear"), readNumber(query.maxYear, "maxYear"), "year");
  if (rating) filter.rating = rating;
  if (year) filter.releaseYear = year;
  if (query.director) filter.directors = contains(query.director);
  const movies = await Movie.find(filter);
  return movies.sort(bestFirst);
}

module.exports = { TYPES, basicSearch, advancedSearch };
