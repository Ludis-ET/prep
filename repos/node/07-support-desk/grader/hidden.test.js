// Hidden grader tests. Don't open this file until you've finished the task.
const { as, makeUser } = require("../tests/helpers");
const Ticket = require("../src/models/Ticket");
const Reply = require("../src/models/Reply");

let alice, bob, agent;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  agent = await makeUser("agent", { isStaff: true });
});

test("another customer's ticket does not exist for you", async () => {
  const t = await Ticket.create({ title: "Private", author: alice._id });
  expect((await as(bob).get(`/api/tickets/${t.id}`)).status).toBe(404);
  expect((await as(bob).post(`/api/tickets/${t.id}/replies`).send({ body: "hi" })).status).toBe(404);
  expect((await as(bob).post(`/api/tickets/${t.id}/close`)).status).toBe(404);
  const saved = await Ticket.findById(t._id);
  expect(saved.status).toBe("open");
  expect(await Reply.countDocuments()).toBe(0);
});

test("an agent can close any ticket", async () => {
  const t = await Ticket.create({ title: "Login", author: alice._id });
  expect((await as(agent).post(`/api/tickets/${t.id}/close`)).status).toBe(200);
  expect((await Ticket.findById(t._id)).status).toBe("closed");
});

test("closing twice is rejected", async () => {
  const t = await Ticket.create({ title: "Login", author: alice._id });
  await as(alice).post(`/api/tickets/${t.id}/close`);
  const res = await as(alice).post(`/api/tickets/${t.id}/close`);
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: "Ticket is already closed." });
});

test("the author can reply to their own ticket", async () => {
  const t = await Ticket.create({ title: "Login", author: alice._id });
  const res = await as(alice).post(`/api/tickets/${t.id}/replies`).send({ body: "More info" });
  expect(res.status).toBe(201);
  expect(res.body.author).toBe("alice");
});

test("replyCount is per ticket in the list", async () => {
  const a = await Ticket.create({ title: "A", author: alice._id });
  await Ticket.create({ title: "B", author: alice._id });
  await Reply.create([{ ticket: a._id, author: agent._id, body: "one" }, { ticket: a._id, author: agent._id, body: "two" }]);
  const counts = Object.fromEntries((await as(alice).get("/api/tickets")).body.map(t => [t.title, t.replyCount]));
  expect(counts).toEqual({ A: 2, B: 0 });
});

test("the status filter still works for customers", async () => {
  await Ticket.create({ title: "Open one", author: alice._id });
  await Ticket.create({ title: "Closed one", author: alice._id, status: "closed" });
  await Ticket.create({ title: "Bob closed", author: bob._id, status: "closed" });
  expect((await as(alice).get("/api/tickets?status=closed")).body.map(t => t.title)).toEqual(["Closed one"]);
});

test("priority defaults to normal and rejects unknown values", async () => {
  expect((await as(alice).post("/api/tickets").send({ title: "x" })).body.priority).toBe("normal");
  expect((await as(alice).post("/api/tickets").send({ title: "x", priority: "urgent" })).status).toBe(400);
});

test("a blank reply is rejected", async () => {
  const t = await Ticket.create({ title: "Login", author: alice._id });
  expect((await as(agent).post(`/api/tickets/${t.id}/replies`).send({ body: "  " })).status).toBe(400);
  expect(await Reply.countDocuments()).toBe(0);
});

test("an agent cannot reply to a closed ticket", async () => {
  const t = await Ticket.create({ title: "Login", author: alice._id, status: "closed" });
  expect((await as(agent).post(`/api/tickets/${t.id}/replies`).send({ body: "hi" })).status).toBe(400);
});
