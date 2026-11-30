const { as, makeUser } = require("./helpers");
const Ticket = require("../src/models/Ticket");

let alice, bob, agent;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  agent = await makeUser("agent", { isStaff: true });
});

test("a created ticket is saved", async () => {
  const res = await as(alice).post("/api/tickets").send({ title: "Order arrived damaged", priority: "high" });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ author: "alice", status: "open", priority: "high" });
  const list = await as(alice).get("/api/tickets");
  expect(list.body.map(t => t.title)).toEqual(["Order arrived damaged"]);
});

test("a blank or missing title is rejected", async () => {
  expect((await as(alice).post("/api/tickets").send({ title: "   " })).status).toBe(400);
  expect((await as(alice).post("/api/tickets").send({ description: "no title" })).status).toBe(400);
  expect(await Ticket.countDocuments()).toBe(0);
});

test("an agent's reply is saved with the agent as its author", async () => {
  const ticket = await Ticket.create({ title: "Refund", author: alice._id });
  const res = await as(agent).post(`/api/tickets/${ticket.id}/replies`).send({ body: "Refund issued." });
  expect(res.status).toBe(201);
  expect(res.body.author).toBe("agent");
  const detail = await as(alice).get(`/api/tickets/${ticket.id}`);
  expect(detail.body.replies.map(r => r.body)).toEqual(["Refund issued."]);
  expect(detail.body.replyCount).toBe(1);
});

test("a closed ticket takes no replies", async () => {
  const ticket = await Ticket.create({ title: "Login", author: alice._id, status: "closed" });
  const res = await as(alice).post(`/api/tickets/${ticket.id}/replies`).send({ body: "Still broken" });
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: "Ticket is closed." });
});

test("closing a ticket is saved", async () => {
  const ticket = await Ticket.create({ title: "Login", author: alice._id });
  expect((await as(alice).post(`/api/tickets/${ticket.id}/close`)).status).toBe(200);
  const detail = await as(alice).get(`/api/tickets/${ticket.id}`);
  expect(detail.body.status).toBe("closed");
  expect(detail.body.closedAt).not.toBeNull();
});

test("customers only see their own tickets", async () => {
  await Ticket.create({ title: "Alice's ticket", author: alice._id });
  await Ticket.create({ title: "Bob's ticket", author: bob._id });
  expect((await as(bob).get("/api/tickets")).body.map(t => t.title)).toEqual(["Bob's ticket"]);
  expect((await as(agent).get("/api/tickets")).body).toHaveLength(2);
});
