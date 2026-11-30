// Edge cases for the search API. Every rule here comes from README.md.
const { as } = require("../tests/helpers");
const { buildCatalog, PUBLISHED_BEST_FIRST } = require("../tests/fixtures");

const api = as(null);
const titles = res => res.body.map(m => m.title);
const search = params => api.get("/api/movies/search").query(params);
const advanced = params => api.get("/api/movies/advanced-search").query(params);
beforeEach(buildCatalog);

describe("basic search", () => {
  test("spaces around the query are ignored", async () => {
    expect(titles(await search({ q: "   dark   ", type: "title" }))).toEqual(["The Dark Knight"]);
  });

  test("a match inside a word", async () => {
    expect(titles(await search({ q: "ARK", type: "title" }))).toEqual(["The Dark Knight"]);
  });

  test("regex characters are matched literally", async () => {
    const paren = await search({ q: "(" });
    expect([paren.status, paren.body]).toEqual([200, []]);
    expect(titles(await search({ q: ".*", type: "title" }))).toEqual([]);
  });

  test("a non-ASCII query doesn't crash", async () => {
    const res = await search({ q: "é" });
    expect([res.status, res.body]).toEqual([200, []]);
  });

  test("type values are exact", async () => {
    expect((await search({ q: "dark", type: "TITLE" })).status).toBe(400);
    expect((await search({ q: "dark", type: "" })).status).toBe(400);
  });

  test("a missing q is rejected", async () => {
    expect((await api.get("/api/movies/search")).status).toBe(400);
  });

  test("a celebs search ignores titles", async () => {
    expect(titles(await search({ q: "interstellar", type: "celebs" }))).toEqual([]);
  });

  test("unpublished cast matches stay hidden", async () => {
    // Christian Bale is also in an unpublished movie.
    expect(titles(await search({ q: "bale" }))).toEqual(["The Dark Knight"]);
  });

  test("a query that matches everything is sorted and unique", async () => {
    const result = titles(await search({ q: "e" }));
    expect(new Set(result).size).toBe(result.length);
    expect(result).toEqual(PUBLISHED_BEST_FIRST.filter(t => result.includes(t)));
  });

  test("response shape", async () => {
    const [movie] = (await search({ q: "arrival" })).body;
    expect(Object.keys(movie).sort()).toEqual(["cast", "description", "directors", "genres", "id", "popularity", "rating", "releaseYear", "title", "writers"]);
    expect(movie.genres.sort()).toEqual(["Drama", "Sci-Fi"]);
    expect(movie.cast).toEqual(["Amy Adams"]);
  });
});

describe("advanced search", () => {
  test("empty items in the genre list are ignored", async () => {
    expect(titles(await advanced({ genres: ",Sci-Fi,," })).sort()).toEqual(["Arrival", "Interstellar", "Tenet"]);
  });

  test("an unknown genre returns nothing", async () => {
    expect(titles(await advanced({ genres: "Horror" }))).toEqual([]);
  });

  test("a repeated genre returns each movie once", async () => {
    const result = titles(await advanced({ genres: "Drama,Drama" }));
    expect(result.sort()).toEqual(["Arrival", "Interstellar", "Smith Family Reunion", "The Dark Knight"]);
  });

  test("min equal to max is inclusive", async () => {
    expect(titles(await advanced({ minRating: "7.9", maxRating: "7.9" }))).toEqual(["Arrival", "Smith Family Reunion"]);
  });

  test("the full rating range", async () => {
    expect(titles(await advanced({ minRating: "0", maxRating: "10" }))).toEqual(PUBLISHED_BEST_FIRST);
  });

  test("only a lower year bound", async () => {
    expect(titles(await advanced({ minYear: "2020" }))).toEqual(["Tenet", "Barbie"]);
  });

  test("only an upper year bound", async () => {
    expect(titles(await advanced({ maxYear: "2008" }))).toEqual(["The Dark Knight"]);
  });

  test("a fractional year is rejected", async () => {
    expect((await advanced({ minYear: "2010.5" })).status).toBe(400);
  });

  test("blank numbers count as not given", async () => {
    expect(titles(await advanced({ minRating: "", maxYear: " " }))).toEqual(PUBLISHED_BEST_FIRST);
  });

  test("director and writer together", async () => {
    expect(titles(await advanced({ director: "nolan", writer: "jonathan" })).sort()).toEqual(["Interstellar", "The Dark Knight"]);
  });

  test("every filter at once", async () => {
    const res = await advanced({ genres: "Action,Drama", minRating: "7", maxRating: "9", minYear: "2008", maxYear: "2020", director: "nolan", writer: "nolan" });
    expect(titles(res)).toEqual(["The Dark Knight", "Interstellar", "Tenet"]);
  });
});
