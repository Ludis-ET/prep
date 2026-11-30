// Edge cases for issue creation. Every rule here comes from README.md.
const { as } = require("../tests/helpers");
const { setup, create } = require("../tests/helpers-issues");
const Issue = require("../src/models/Issue");
const Activity = require("../src/models/Activity");

let d;
beforeEach(async () => { d = await setup(); });

test("title length limit", async () => {
  expect((await create(d.alice, { title: "x".repeat(200), team: d.eng.id })).status).toBe(201);
  expect((await create(d.alice, { title: "x".repeat(201), team: d.eng.id })).status).toBe(400);
});

test("inner spaces in the title are kept, outer ones trimmed", async () => {
  expect((await create(d.alice, { title: "  Fix   the  thing  ", team: d.eng.id })).body.title).toBe("Fix   the  thing");
});

test("invalid status and priority", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, status: "doing" })).status).toBe(400);
  expect((await create(d.alice, { title: "x", team: d.eng.id, priority: "HIGH" })).status).toBe(400);
});

test("an unknown assignee", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, assignee: "665000000000000000000000" })).body.errors).toHaveProperty("assignee");
});

test("the team must be an id", async () => {
  expect((await create(d.alice, { title: "x", team: "ENG" })).status).toBe(400);
});

test("requests without a known user are rejected", async () => {
  expect((await create(null, { title: "x", team: d.eng.id })).status).toBe(401);
});

test("a null parent is allowed", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, parent: null })).body.parent).toBeNull();
});

test("an empty label list", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, labels: [] })).body.labels).toEqual([]);
});

test("a repeated label id is stored once", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, labels: [d.bug.id, d.bug.id] })).body.labels).toEqual(["bug"]);
});

test("explicit defaults", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, status: "todo", priority: "none", description: "" })).body).toMatchObject({ status: "todo", priority: "none", description: "" });
});

test("a grandchild issue", async () => {
  const a = (await create(d.alice, { title: "A", team: d.eng.id })).body;
  const b = (await create(d.alice, { title: "B", team: d.eng.id, parent: a.id })).body;
  const c = (await create(d.alice, { title: "C", team: d.eng.id, parent: b.id })).body;
  expect([c.identifier, c.parent]).toEqual(["ENG-3", "ENG-2"]);
  expect((await as(d.alice).get("/api/issues/ENG-2")).body.subIssues).toEqual(["ENG-3"]);
});

test("three teams interleaved", async () => {
  const ids = [];
  for (const t of [d.eng, d.des, d.ops, d.des, d.eng, d.ops]) ids.push((await create(d.alice, { title: "t", team: t.id })).body.identifier);
  expect(ids).toEqual(["ENG-1", "DES-1", "OPS-1", "DES-2", "ENG-2", "OPS-2"]);
});

test("a failed create doesn't use up a number", async () => {
  await create(d.alice, { title: "bad", team: d.eng.id, labels: ["665000000000000000000000"] });
  expect((await create(d.alice, { title: "good", team: d.eng.id })).body.identifier).toBe("ENG-1");
});

test("one activity entry per issue", async () => {
  await create(d.alice, { title: "a", team: d.eng.id });
  await create(d.bob, { title: "b", team: d.eng.id });
  expect((await Activity.find().sort({ createdAt: 1, _id: 1 })).map(a => a.message)).toEqual(["alice created ENG-1", "bob created ENG-2"]);
});

test("an unknown team filter returns an empty list", async () => {
  await create(d.alice, { title: "a", team: d.eng.id });
  expect((await as(d.alice).get("/api/issues?team=NOPE")).body).toEqual([]);
});

test("malformed identifiers are 404", async () => {
  for (const id of ["ENG", "eng-1", "ENG-x", "ENG-1-2"]) expect([id, (await as(d.alice).get(`/api/issues/${id}`)).status]).toEqual([id, 404]);
});

test("the list returns every team in order", async () => {
  for (const t of [d.ops, d.eng, d.des, d.eng]) await create(d.alice, { title: "t", team: t.id });
  expect((await as(d.alice).get("/api/issues")).body.map(i => i.identifier)).toEqual(["DES-1", "ENG-1", "ENG-2", "OPS-1"]);
});

test("unknown fields in the body can't set the number or author", async () => {
  const res = await create(d.alice, { title: "x", team: d.eng.id, number: 42, createdBy: String(d.bob._id) });
  expect(res.body.identifier).toBe("ENG-1");
  expect(String((await Issue.findById(res.body.id)).createdBy)).toBe(String(d.alice._id));
  expect(await Issue.countDocuments()).toBe(1);
});
