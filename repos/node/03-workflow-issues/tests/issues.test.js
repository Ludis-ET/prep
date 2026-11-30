const { as } = require("./helpers");
const { setup, create } = require("./helpers-issues");
const Issue = require("../src/models/Issue");
const Activity = require("../src/models/Activity");

let d;
beforeEach(async () => { d = await setup(); });

test("creating an issue returns the saved issue", async () => {
  const res = await create(d.alice, { title: "Login button misaligned", team: d.eng.id });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ identifier: "ENG-1", number: 1, team: "ENG", status: "todo", priority: "none", parent: null, labels: [], subIssues: [] });
  expect(await Issue.countDocuments()).toBe(1);
});

test("numbers count up separately per team", async () => {
  const made = [];
  for (const team of [d.eng, d.eng, d.des, d.eng]) made.push((await create(d.alice, { title: "Task", team: team.id })).body.identifier);
  expect(made).toEqual(["ENG-1", "ENG-2", "DES-1", "ENG-3"]);
});

test("a title is required and can't be blank", async () => {
  const blank = await create(d.alice, { title: "   ", team: d.eng.id });
  expect(blank.status).toBe(400);
  expect(blank.body.errors).toHaveProperty("title");
  expect((await create(d.alice, { team: d.eng.id })).status).toBe(400);
  expect(await Issue.countDocuments()).toBe(0);
});

test("a sub-issue is linked to its parent", async () => {
  const parent = (await create(d.alice, { title: "Checkout redesign", team: d.eng.id })).body;
  const child = await create(d.alice, { title: "Update button colors", team: d.eng.id, parent: parent.id });
  expect(child.status).toBe(201);
  expect(child.body).toMatchObject({ identifier: "ENG-2", parent: "ENG-1" });
  expect((await as(d.alice).get("/api/issues/ENG-1")).body.subIssues).toEqual(["ENG-2"]);
});

test("a parent must belong to the same team", async () => {
  const parent = (await create(d.alice, { title: "Brand refresh", team: d.des.id })).body;
  const res = await create(d.alice, { title: "Child", team: d.eng.id, parent: parent.id });
  expect(res.status).toBe(400);
  expect(res.body.errors).toHaveProperty("parent");
  expect(await Issue.countDocuments()).toBe(1);
});

test("creation is logged", async () => {
  await create(d.alice, { title: "Logged", team: d.eng.id });
  const entries = await Activity.find();
  expect(entries).toHaveLength(1);
  expect([entries[0].verb, entries[0].message, String(entries[0].actor)]).toEqual(["created", "alice created ENG-1", String(d.alice._id)]);
});
