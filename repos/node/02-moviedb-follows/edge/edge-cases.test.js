// Edge cases for follows and notifications. Every rule here comes from README.md.
const { as } = require("../tests/helpers");
const { setup, follow, unfollow, createMovie, publish, notifications } = require("../tests/helpers-follows");

let d;
beforeEach(async () => { d = await setup(); });

test("requests without a known user are rejected", async () => {
  expect((await as(null).get("/api/me/following")).status).toBe(401);
  expect((await as(null).get("/api/me/notifications/unread-count")).status).toBe(401);
});

test("unfollowing an unknown actor is 404, and one you don't follow is 400", async () => {
  expect((await unfollow(d.alice, { id: "665000000000000000000000" })).status).toBe(404);
  expect((await unfollow(d.alice, d.keanu)).status).toBe(400);
});

test("publishing an unknown movie is 404", async () => {
  expect((await publish(d.admin, "665000000000000000000000")).status).toBe(404);
});

test("reading an unknown or malformed notification is 404", async () => {
  expect((await as(d.alice).post("/api/me/notifications/665000000000000000000000/read")).status).toBe(404);
  expect((await as(d.alice).post("/api/me/notifications/abc/read")).status).toBe(404);
});

test("you can follow again after unfollowing", async () => {
  await follow(d.alice, d.keanu);
  await unfollow(d.alice, d.keanu);
  expect((await follow(d.alice, d.keanu)).status).toBe(201);
  expect((await as(d.alice).get("/api/me/following")).body).toHaveLength(1);
});

test("the following list is sorted by name and private", async () => {
  for (const actor of [d.laurence, d.keanu, d.carrie]) await follow(d.alice, actor);
  expect((await as(d.alice).get("/api/me/following")).body.map(a => a.name)).toEqual(["Carrie-Anne Moss", "Keanu Reeves", "Laurence Fishburne"]);
  expect((await as(d.bob).get("/api/me/following")).body).toEqual([]);
});

test("creating a movie needs a title and known actors", async () => {
  expect((await as(d.admin).post("/api/admin/movies").send({ actorIds: [d.keanu.id] })).status).toBe(400);
  expect((await createMovie(d.admin, "X", [{ id: "665000000000000000000000" }])).status).toBe(400);
});

test("a movie without a cast can be published", async () => {
  const movie = (await createMovie(d.admin, "Documentary", [])).body;
  expect((await publish(d.admin, movie.id)).status).toBe(200);
});

test("publishing twice is rejected and doesn't notify again", async () => {
  await follow(d.alice, d.keanu);
  const movie = (await createMovie(d.admin, "John Wick", [d.keanu])).body;
  await publish(d.admin, movie.id);
  expect((await publish(d.admin, movie.id)).status).toBe(400);
  expect((await notifications(d.alice)).results).toHaveLength(1);
});

test("nobody follows the cast", async () => {
  await publish(d.admin, (await createMovie(d.admin, "Speed", [d.keanu])).body.id);
  expect((await notifications(d.alice)).unreadCount).toBe(0);
});

test("two movies, two notifications", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "Speed", [d.keanu])).body.id);
  await publish(d.admin, (await createMovie(d.admin, "Point Break", [d.keanu])).body.id);
  expect((await notifications(d.alice)).unreadCount).toBe(2);
});

test("following after publish doesn't backfill", async () => {
  await publish(d.admin, (await createMovie(d.admin, "Speed", [d.keanu])).body.id);
  await follow(d.alice, d.keanu);
  expect((await notifications(d.alice)).results).toEqual([]);
});

test("the unread count starts at zero", async () => {
  expect((await as(d.alice).get("/api/me/notifications/unread-count")).body).toEqual({ unreadCount: 0 });
});

test("marking read twice is harmless", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "Speed", [d.keanu])).body.id);
  const [n] = (await notifications(d.alice)).results;
  expect((await as(d.alice).post(`/api/me/notifications/${n.id}/read`)).status).toBe(200);
  expect((await as(d.alice).post(`/api/me/notifications/${n.id}/read`)).status).toBe(200);
  expect((await as(d.alice).get("/api/me/notifications/unread-count")).body).toEqual({ unreadCount: 0 });
});

test("the list count matches the unread endpoint", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.alice, d.carrie);
  await publish(d.admin, (await createMovie(d.admin, "The Matrix", [d.keanu, d.carrie])).body.id);
  const list = await notifications(d.alice);
  expect((await as(d.alice).get("/api/me/notifications/unread-count")).body.unreadCount).toBe(list.unreadCount);
  expect(list.unreadCount).toBe(2);
});

test("you can read a single notification of your own", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "Speed", [d.keanu])).body.id);
  const [n] = (await notifications(d.alice)).results;
  expect((await as(d.alice).get(`/api/me/notifications/${n.id}`)).body).toMatchObject({ id: n.id, message: "Keanu Reeves has a new movie: Speed" });
});
