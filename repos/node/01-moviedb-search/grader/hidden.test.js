// Hidden grader tests. Don't open this file until you've finished the task.
const { as } = require("../tests/helpers");
const { buildCatalog } = require("../tests/fixtures");

const api = as(null);
const titles = res => res.body.map(m => m.title);
beforeEach(buildCatalog);

test("an 'all' search includes the description", async () => {
  expect(titles(await api.get("/api/movies/search?q=WORMHOLE"))).toEqual(["Interstellar"]);
});

test("a celebs search includes directors", async () => {
  expect(titles(await api.get("/api/movies/search?q=gerwig&type=celebs"))).toEqual(["Barbie"]);
});

test("the default type is all", async () => {
  expect(titles(await api.get("/api/movies/search?q=joker"))).toEqual(["The Dark Knight"]);
});

test("a blank query and an unknown type are rejected", async () => {
  expect((await api.get("/api/movies/search?q=%20%20%20")).status).toBe(400);
  expect((await api.get("/api/movies/search?q=x&type=plot")).status).toBe(400);
});

test("the writer filter", async () => {
  expect(titles(await api.get("/api/movies/advanced-search?writer=jonathan")).sort()).toEqual(["Interstellar", "The Dark Knight"]);
});

test("the director filter is a case-insensitive partial match", async () => {
  expect(titles(await api.get("/api/movies/advanced-search?director=VILLENEUVE"))).toEqual(["Arrival"]);
});

test("filters combine with AND", async () => {
  expect(titles(await api.get("/api/movies/advanced-search?genres=Sci-Fi&director=nolan&minYear=2015"))).toEqual(["Tenet"]);
});

test("genre names with spaces after the commas", async () => {
  expect(titles(await api.get("/api/movies/advanced-search?genres=Crime,%20Comedy"))).toEqual(["The Dark Knight", "Smith Family Reunion", "Barbie"]);
});

test("min greater than max is rejected", async () => {
  expect((await api.get("/api/movies/advanced-search?minRating=9&maxRating=7")).status).toBe(400);
  expect((await api.get("/api/movies/advanced-search?minYear=2020&maxYear=2010")).status).toBe(400);
});

test("non-numeric filters are rejected", async () => {
  expect((await api.get("/api/movies/advanced-search?minRating=high")).status).toBe(400);
  expect((await api.get("/api/movies/advanced-search?maxYear=soon")).status).toBe(400);
});
