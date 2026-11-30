// Hidden grader tests. Don't open this file until you've finished the task.
const { as } = require("../tests/helpers");
const { setup, follow, unfollow, createMovie, publish, notifications } = require("../tests/helpers-follows");
const Notification = require("../src/models/Notification");

let d;
beforeEach(async () => { d = await setup(); });

test("following an unknown actor is 404", async () => {
  expect((await as(d.alice).post("/api/actors/665000000000000000000000/follow")).status).toBe(404);
});

test("non-admins can't create or publish", async () => {
  expect((await createMovie(d.alice, "Nope", [d.keanu])).status).toBe(403);
  const movie = (await createMovie(d.admin, "The Matrix", [d.keanu])).body;
  expect((await publish(d.alice, movie.id)).status).toBe(403);
  expect(await Notification.countDocuments()).toBe(0);
});

test("the notification message text", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "John Wick", [d.keanu])).body.id);
  const [n] = (await notifications(d.alice)).results;
  expect(n.message).toBe("Keanu Reeves has a new movie: John Wick");
  expect([n.actor.name, n.movie.title, n.isRead]).toEqual(["Keanu Reeves", "John Wick", false]);
});

test("notifications are private and newest first", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "First", [d.keanu])).body.id);
  await publish(d.admin, (await createMovie(d.admin, "Second", [d.keanu])).body.id);
  expect((await notifications(d.alice)).results.map(n => n.movie.title)).toEqual(["Second", "First"]);
  expect((await notifications(d.bob)).results).toEqual([]);
});

test("you can't read someone else's notification", async () => {
  await follow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "John Wick", [d.keanu])).body.id);
  const [n] = (await notifications(d.alice)).results;
  expect((await as(d.bob).post(`/api/me/notifications/${n.id}/read`)).status).toBe(404);
  expect((await as(d.bob).get(`/api/me/notifications/${n.id}`)).status).toBe(404);
  expect((await notifications(d.alice)).unreadCount).toBe(1);
});

test("reading one notification leaves the others from the same movie unread", async () => {
  await follow(d.alice, d.keanu);
  await follow(d.alice, d.carrie);
  await publish(d.admin, (await createMovie(d.admin, "The Matrix", [d.keanu, d.carrie])).body.id);
  const [a] = (await notifications(d.alice)).results;
  await as(d.alice).post(`/api/me/notifications/${a.id}/read`);
  expect((await notifications(d.alice)).results.map(n => n.isRead).sort()).toEqual([false, true]);
});

test("an unfollowed actor doesn't notify", async () => {
  await follow(d.alice, d.keanu);
  await unfollow(d.alice, d.keanu);
  await publish(d.admin, (await createMovie(d.admin, "John Wick", [d.keanu])).body.id);
  expect((await notifications(d.alice)).results).toEqual([]);
});
