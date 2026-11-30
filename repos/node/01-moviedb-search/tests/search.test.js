const { as } = require("./helpers");
const { buildCatalog, PUBLISHED_BEST_FIRST } = require("./fixtures");

const api = as(null);
const titles = res => res.body.map(m => m.title);
beforeEach(buildCatalog);

describe("basic search", () => {
  test("title search is a case-insensitive partial match", async () => {
    const res = await api.get("/api/movies/search?q=dark&type=title");
    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["The Dark Knight"]);
  });

  test("the search type is respected", async () => {
    expect(titles(await api.get("/api/movies/search?q=nolan&type=title"))).toEqual([]);
    expect(titles(await api.get("/api/movies/search?q=nolan&type=celebs")).sort()).toEqual(["Interstellar", "Tenet", "The Dark Knight"]);
  });

  test("an 'all' search returns each movie once", async () => {
    expect(titles(await api.get("/api/movies/search?q=smith&type=all"))).toEqual(["Smith Family Reunion"]);
  });
});

describe("advanced search", () => {
  test("rating and year ranges are inclusive", async () => {
    const res = await api.get("/api/movies/advanced-search?minRating=7.5&maxRating=10&minYear=2010&maxYear=2016");
    expect(res.status).toBe(200);
    expect(titles(res).sort()).toEqual(["Arrival", "Interstellar", "Smith Family Reunion"]);
  });

  test("genres match any, and only published movies are returned", async () => {
    const res = await api.get("/api/movies/advanced-search?genres=Sci-Fi,Comedy");
    expect(titles(res).sort()).toEqual(["Arrival", "Barbie", "Interstellar", "Smith Family Reunion", "Tenet"]);
  });

  test("results are sorted by rating, then popularity", async () => {
    expect(titles(await api.get("/api/movies/advanced-search"))).toEqual(PUBLISHED_BEST_FIRST);
  });
});
