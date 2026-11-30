// Hidden grader tests. Don't open this file until you've finished the task.
const { as } = require("../tests/helpers");
const { setup, create } = require("../tests/helpers-issues");
const Issue = require("../src/models/Issue");
const Activity = require("../src/models/Activity");

let d;
beforeEach(async () => { d = await setup(); });

test("optional fields are saved", async () => {
  const res = await create(d.alice, { title: "Full", team: d.eng.id, description: "Details", status: "in_progress", priority: "high", assignee: d.bob.id, labels: [d.bug.id, d.ui.id] });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ description: "Details", status: "in_progress", priority: "high", assignee: "bob" });
  expect(res.body.labels.sort()).toEqual(["bug", "ui"]);
});

test("the team is required and must exist", async () => {
  expect((await create(d.alice, { title: "x" })).body.errors).toHaveProperty("team");
  expect((await create(d.alice, { title: "x", team: "665000000000000000000000" })).status).toBe(400);
});

test("an unknown parent or label creates nothing", async () => {
  expect((await create(d.alice, { title: "x", team: d.eng.id, parent: "665000000000000000000000" })).status).toBe(400);
  expect((await create(d.alice, { title: "x", team: d.eng.id, labels: ["665000000000000000000000"] })).status).toBe(400);
  expect(await Issue.countDocuments()).toBe(0);
  expect(await Activity.countDocuments()).toBe(0);
});

test("numbering continues after gaps", async () => {
  await Issue.create({ team: d.ops._id, number: 7, title: "Legacy", createdBy: d.alice._id });
  expect((await create(d.alice, { title: "Next", team: d.ops.id })).body.identifier).toBe("OPS-8");
});

test("a sub-issue gets its own number in the sequence", async () => {
  const parent = (await create(d.alice, { title: "Parent", team: d.eng.id })).body;
  await create(d.alice, { title: "Sibling", team: d.eng.id });
  expect((await create(d.alice, { title: "Child", team: d.eng.id, parent: parent.id })).body.identifier).toBe("ENG-3");
});

test("the list can filter by team", async () => {
  await create(d.alice, { title: "A", team: d.eng.id });
  await create(d.alice, { title: "B", team: d.des.id });
  const res = await as(d.alice).get("/api/issues?team=DES");
  expect([res.status, res.body.map(i => i.identifier)]).toEqual([200, ["DES-1"]]);
});

test("an unknown identifier is 404", async () => {
  expect((await as(d.alice).get("/api/issues/ENG-99")).status).toBe(404);
});
