// Query building for basic and advanced movie search. The rules are in README.md.
const Movie = require("../models/Movie");
const { HttpError } = require("../middleware/errors");
const escapeRegex = require("../utils/escapeRegex");

const TYPES = ["all", "title", "celebs"];

// A pattern that matches text containing `text`: literally, ignoring case and surrounding spaces.
function contains(text) {
  return new RegExp(escapeRegex(String(text).trim()), "i");
}

// Best first: rating, then popularity. A comparator must return a number (negative, zero, positive).
function bestFirst(a, b) {
  return b.rating - a.rating || b.popularity - a.popularity;
}

const FIELDS = {
  title: ["title"],
  celebs: ["cast", "directors"],
  all: ["title", "description", "cast", "directors"],
};

async function basicSearch(q, type) {
  const fields = FIELDS[type];
  if (!fields) throw new HttpError(400, `Unknown search type: ${type}`);
  const pattern = contains(q);
  // One query with $or, so a movie that matches several fields comes back once.
  const movies = await Movie.find({ isPublished: true, $or: fields.map(field => ({ [field]: pattern })) });
  return movies.sort(bestFirst);
}

// Reads an optional number from the query string: undefined when missing or blank.
function readNumber(value, name, { integer = false } = {}) {
  if (value === undefined || String(value).trim() === "") return undefined;
  const number = Number(value);
  if (Number.isNaN(number) || (integer && !Number.isInteger(number))) {
    throw new HttpError(400, `${name} must be a${integer ? " whole" : ""} number.`);
  }
  return number;
}

function range(min, max, name) {
  if (min !== undefined && max !== undefined && min > max) throw new HttpError(400, `min ${name} is greater than max ${name}.`);
  const condition = {};
  if (min !== undefined) condition.$gte = min;
  if (max !== undefined) condition.$lte = max;
  return Object.keys(condition).length ? condition : undefined;
}

async function advancedSearch(query) {
  const filter = { isPublished: true };
  if (query.genres) {
    const names = String(query.genres).split(",").map(g => g.trim()).filter(Boolean);
    if (names.length) filter.genres = { $in: names };
  }
  const rating = range(readNumber(query.minRating, "minRating"), readNumber(query.maxRating, "maxRating"), "rating");
  const year = range(
    readNumber(query.minYear, "minYear", { integer: true }),
    readNumber(query.maxYear, "maxYear", { integer: true }),
    "year",
  );
  if (rating) filter.rating = rating;
  if (year) filter.releaseYear = year;
  if (query.director) filter.directors = contains(query.director);
  if (query.writer) filter.writers = contains(query.writer);
  const movies = await Movie.find(filter);
  return movies.sort(bestFirst);
}

module.exports = { TYPES, basicSearch, advancedSearch };
