// Shared test data. Don't change it.
const Movie = require("../src/models/Movie");

const CATALOG = [
  { title: "Barbie", releaseYear: 2023, rating: 6.8, popularity: 880, genres: ["Comedy"], directors: ["Greta Gerwig"], writers: ["Greta Gerwig"], cast: ["Margot Robbie", "Ryan Gosling"], description: "A doll leaves Barbieland for the real world." },
  { title: "Smith Family Reunion", releaseYear: 2012, rating: 7.9, popularity: 300, genres: ["Comedy", "Drama"], cast: ["Will Smith", "Maggie Smith"], description: "Two Smiths, one awkward weekend." },
  { title: "The Dark Knight", releaseYear: 2008, rating: 9.0, popularity: 950, genres: ["Action", "Crime", "Drama"], directors: ["Christopher Nolan"], writers: ["Jonathan Nolan", "Christopher Nolan"], cast: ["Christian Bale", "Heath Ledger"], description: "Batman faces the Joker in Gotham." },
  { title: "Tenet", releaseYear: 2020, rating: 7.3, popularity: 700, genres: ["Action", "Sci-Fi"], directors: ["Christopher Nolan"], writers: ["Christopher Nolan"], cast: ["John David Washington"], description: "Time runs backwards for a secret agent." },
  { title: "Arrival", releaseYear: 2016, rating: 7.9, popularity: 600, genres: ["Sci-Fi", "Drama"], directors: ["Denis Villeneuve"], cast: ["Amy Adams"], description: "A linguist decodes an alien language." },
  { title: "Interstellar", releaseYear: 2014, rating: 8.7, popularity: 900, genres: ["Sci-Fi", "Drama"], directors: ["Christopher Nolan"], writers: ["Jonathan Nolan"], cast: ["Matthew McConaughey", "Anne Hathaway"], description: "Explorers travel through a wormhole to save humanity." },
  // Unpublished movies must never appear in any result.
  { title: "Dark Waters Rising", releaseYear: 2019, rating: 8.1, popularity: 100, genres: ["Drama"], cast: ["Christian Bale"], description: "Unreleased director's cut.", isPublished: false },
  { title: "Moonfall Directors Cut", releaseYear: 2022, rating: 8.0, popularity: 50, genres: ["Sci-Fi"], directors: ["Denis Villeneuve"], description: "Unreleased.", isPublished: false },
];

const PUBLISHED_BEST_FIRST = [
  "The Dark Knight", // 9.0
  "Interstellar", // 8.7
  "Arrival", // 7.9, popularity 600
  "Smith Family Reunion", // 7.9, popularity 300
  "Tenet", // 7.3
  "Barbie", // 6.8
];

async function buildCatalog() {
  await Movie.insertMany(CATALOG.map(m => ({ isPublished: true, ...m })));
}

module.exports = { buildCatalog, PUBLISHED_BEST_FIRST };
