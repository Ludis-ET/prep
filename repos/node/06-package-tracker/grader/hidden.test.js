// Hidden grader tests. Don't open this file until you've finished the task.
const { as, makeUser } = require("../tests/helpers");
const Package = require("../src/models/Package");
const Checkpoint = require("../src/models/Checkpoint");

const URL = "/api/packages/HID1/checkpoints";
let alice, eve, scanner, pkg;
beforeEach(async () => {
  alice = await makeUser("alice");
  eve = await makeUser("eve");
  scanner = await makeUser("scanner", { isStaff: true });
  pkg = await Package.create({ trackingNumber: "HID1", sender: alice._id, recipientName: "Bob" });
});

const scan = (status, timestamp, location = "Hub") => as(scanner).post(URL).send({ location, status, timestamp });

test("CREATED can't jump to DELIVERED", async () => {
  const res = await scan("DELIVERED", "2027-02-01T10:00:00Z");
  expect([res.status, res.body]).toEqual([400, { error: "Cannot go from CREATED to DELIVERED." }]);
});

test("recovering from an exception", async () => {
  const steps = ["PICKED_UP", "IN_TRANSIT", "EXCEPTION", "OUT_FOR_DELIVERY", "DELIVERED"];
  for (const [i, s] of steps.entries()) expect([s, (await scan(s, `2027-02-01T1${i}:00:00Z`)).status]).toEqual([s, 201]);
  expect((await Package.findById(pkg._id)).currentStatus).toBe("DELIVERED");
});

test("an unknown status is rejected", async () => {
  expect((await scan("LOST", "2027-02-01T10:00:00Z")).status).toBe(400);
  expect(await Checkpoint.countDocuments()).toBe(0);
});

test("an unreadable timestamp is rejected", async () => {
  expect((await scan("PICKED_UP", "yesterday")).status).toBe(400);
});

test("the same timestamp as the latest is allowed", async () => {
  await scan("PICKED_UP", "2027-02-01T10:00:00Z");
  await scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Hub A");
  expect((await scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Hub B")).status).toBe(201);
});

test("a rejected scan changes nothing", async () => {
  await scan("PICKED_UP", "2027-02-01T10:00:00Z");
  await scan("OUT_FOR_DELIVERY", "2027-02-01T11:00:00Z");
  expect((await Package.findById(pkg._id)).currentStatus).toBe("PICKED_UP");
  expect(await Checkpoint.countDocuments()).toBe(1);
});

test("a late scan is rejected even when the transition is valid", async () => {
  await scan("PICKED_UP", "2027-02-01T10:00:00Z");
  await scan("IN_TRANSIT", "2027-02-01T12:00:00Z");
  expect((await scan("IN_TRANSIT", "2027-02-01T11:00:00Z", "Delayed Hub")).body).toEqual({ error: "Scan is older than the latest checkpoint." });
});

test("private package access", async () => {
  await Package.updateOne({ _id: pkg._id }, { isPrivate: true });
  expect((await as(eve).get("/api/packages/HID1")).status).toBe(403);
  expect((await as(scanner).get("/api/packages/HID1")).status).toBe(200);
});

test("deliveredAt stays empty until delivery", async () => {
  expect((await scan("PICKED_UP", "2027-02-01T10:00:00Z")).body.deliveredAt).toBeNull();
});
