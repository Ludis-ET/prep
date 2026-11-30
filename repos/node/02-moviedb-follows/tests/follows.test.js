const { as } = require("./helpers");
const { setup, follow, unfollow, createMovie, publish, notifications } = require("./helpers-follows");
const Follow = require("../src/models/Follow");

let d;
beforeEach(async () => { d = await setup(); });

test("a follow is saved", async () => {
  expect((await follow(d.alice, d.keanu)).status).toBe(201);
  expect((await as(d.alice).get("/api/me/following")).body).toEqual([{ id: d.keanu.id, name: "Keanu Reeves" }]);
});

test("you can't follow the same actor twice", async () => {
  await follow(d.alice, d.keanu);
  expect((await follow(d.alice, d.keanu)).status).toBe(400);
  expect(await Follow.countDocuments({ user: d.alice._id })).toBe(1);
});

test("unfollowing removes only your own follow", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.bob, d.keanu);
  expect((await unfollow(d.alice, d.keanu)).status).toBe(204);
  expect((await as(d.alice).get("/api/me/following")).body).toEqual([]);
  expect((await as(d.bob).get("/api/me/following")).body.map(a => a.name)).toEqual(["Keanu Reeves"]);
});

test("publishing notifies followers once per followed actor", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.alice, d.carrie);
  await follow(d.bob, d.keanu);
  const movie = (await createMovie(d.admin, "The Matrix", [d.keanu, d.carrie])).body;
  expect((await notifications(d.alice)).results).toHaveLength(0);
  expect((await publish(d.admin, movie.id)).status).toBe(200);
  expect((await notifications(d.alice)).results).toHaveLength(2);
  expect((await notifications(d.bob)).results).toHaveLength(1);
});

test("the unread count drops after reading", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.alice, d.carrie);
  await publish(d.admin, (await createMovie(d.admin, "The Matrix", [d.keanu, d.carrie])).body.id);
  expect((await as(d.alice).get("/api/me/notifications/unread-count")).body).toEqual({ unreadCount: 2 });
  const [first] = (await notifications(d.alice)).results;
  await as(d.alice).post(`/api/me/notifications/${first.id}/read`);
  expect((await as(d.alice).get("/api/me/notifications/unread-count")).body).toEqual({ unreadCount: 1 });
});

test("reading a notification marks only that one", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.bob, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "John Wick", [d.keanu])).body.id);
  const [mine] = (await notifications(d.alice)).results;
  const res = await as(d.alice).post(`/api/me/notifications/${mine.id}/read`);
  expect(res.status).toBe(200);
  expect(res.body.isRead).toBe(true);
  expect((await notifications(d.bob)).unreadCount).toBe(1);
});
