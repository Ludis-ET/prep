// Edge cases for the support desk API. Every rule here comes from README.md.
const { as, makeUser } = require("../tests/helpers");
const Ticket = require("../src/models/Ticket");
const Reply = require("../src/models/Reply");

let alice, bob, agent;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  agent = await makeUser("agent", { isStaff: true });
});

test("unknown and malformed ticket ids are 404", async () => {
  for (const id of ["665000000000000000000000", "not-an-id"]) {
    expect((await as(agent).get(`/api/tickets/${id}`)).status).toBe(404);
    expect((await as(agent).post(`/api/tickets/${id}/replies`).send({ body: "hi" })).status).toBe(404);
    expect((await as(agent).post(`/api/tickets/${id}/close`)).status).toBe(404);
  }
});

test("requests without a known user are rejected", async () => {
  expect((await as(null).get("/api/tickets")).status).toBe(401);
  expect((await as(null).post("/api/tickets").send({ title: "x" })).status).toBe(401);
});

test("title length limit", async () => {
  expect((await as(alice).post("/api/tickets").send({ title: "x".repeat(120) })).status).toBe(201);
  expect((await as(alice).post("/api/tickets").send({ title: "x".repeat(121) })).status).toBe(400);
});

test("optional fields default", async () => {
  const res = await as(alice).post("/api/tickets").send({ title: "Help" });
  expect(res.body).toMatchObject({ description: "", priority: "normal", replyCount: 0, closedAt: null });
  expect(typeof res.body.id).toBe("string");
});

test("priority is case-sensitive", async () => {
  expect((await as(alice).post("/api/tickets").send({ title: "x", priority: "HIGH" })).status).toBe(400);
});

test("author, status and closedAt in the body are ignored", async () => {
  const res = await as(alice).post("/api/tickets").send({ title: "x", author: String(bob._id), status: "closed", closedAt: "2027-01-01T00:00:00Z" });
  expect(res.body).toMatchObject({ author: "alice", status: "open", closedAt: null });
  expect(String((await Ticket.findById(res.body.id)).author)).toBe(String(alice._id));
});

test("status filter values", async () => {
  await Ticket.create({ title: "Open", author: alice._id });
  await Ticket.create({ title: "Closed", author: alice._id, status: "closed" });
  expect((await as(alice).get("/api/tickets?status=open")).body.map(t => t.title)).toEqual(["Open"]);
  expect((await as(alice).get("/api/tickets?status=pending")).status).toBe(400);
});

test("the list is newest first", async () => {
  for (const title of ["first", "second", "third"]) await as(alice).post("/api/tickets").send({ title });
  expect((await as(alice).get("/api/tickets")).body.map(t => t.title)).toEqual(["third", "second", "first"]);
});

test("the author closes, then can't reply", async () => {
  const t = (await as(alice).post("/api/tickets").send({ title: "x" })).body;
  await as(alice).post(`/api/tickets/${t.id}/close`);
  expect((await as(alice).post(`/api/tickets/${t.id}/replies`).send({ body: "wait" })).body).toEqual({ error: "Ticket is closed." });
});

test("an agent can read any ticket", async () => {
  const t = await Ticket.create({ title: "Bob's", author: bob._id });
  expect((await as(agent).get(`/api/tickets/${t.id}`)).body.author).toBe("bob");
});

test("replies are oldest first and counted", async () => {
  const t = await Ticket.create({ title: "x", author: alice._id });
  for (const [user, body] of [[alice, "1"], [agent, "2"], [alice, "3"]]) await as(user).post(`/api/tickets/${t.id}/replies`).send({ body });
  const d = (await as(alice).get(`/api/tickets/${t.id}`)).body;
  expect(d.replies.map(r => [r.author, r.body])).toEqual([["alice", "1"], ["agent", "2"], ["alice", "3"]]);
  expect(d.replyCount).toBe(3);
});

test("closing keeps the replies", async () => {
  const t = await Ticket.create({ title: "x", author: alice._id });
  await Reply.create({ ticket: t._id, author: agent._id, body: "Fixed" });
  const r = (await as(agent).post(`/api/tickets/${t.id}/close`)).body;
  expect(r.status).toBe("closed");
  expect(r.replies.map(x => x.body)).toEqual(["Fixed"]);
});

test("reply shape", async () => {
  const t = await Ticket.create({ title: "x", author: alice._id });
  const r = (await as(agent).post(`/api/tickets/${t.id}/replies`).send({ body: "On it" })).body;
  expect(Object.keys(r).sort()).toEqual(["author", "body", "createdAt", "id"]);
});

test("a missing reply body is rejected", async () => {
  const t = await Ticket.create({ title: "x", author: alice._id });
  expect((await as(alice).post(`/api/tickets/${t.id}/replies`).send({})).status).toBe(400);
});
