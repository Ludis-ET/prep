// Edge cases for the tracking API. Every rule here comes from README.md.
const { as, makeUser } = require("../tests/helpers");
const Package = require("../src/models/Package");
const Checkpoint = require("../src/models/Checkpoint");

const URL = "/api/packages/EDGE1/checkpoints";
let alice, scanner, pkg;
beforeEach(async () => {
  alice = await makeUser("alice");
  scanner = await makeUser("scanner", { isStaff: true });
  pkg = await Package.create({ trackingNumber: "EDGE1", sender: alice._id, recipientName: "Bob" });
});

const post = body => as(scanner).post(URL).send(body);
const scan = (status, timestamp, location = "Hub", extra = {}) => post({ location, status, ...(timestamp === undefined ? {} : { timestamp }), ...extra });

test("unknown tracking number", async () => {
  expect((await as(null).get("/api/packages/NOPE")).status).toBe(404);
  expect((await as(scanner).post("/api/packages/NOPE/checkpoints").send({ location: "Hub", status: "PICKED_UP" })).status).toBe(404);
});

test("a public package is visible without a user", async () => {
  expect((await as(null).get("/api/packages/EDGE1")).status).toBe(200);
});

test("only staff can scan", async () => {
  expect((await as(alice).post(URL).send({ location: "Hub", status: "PICKED_UP" })).status).toBe(403);
  expect((await as(null).post(URL).send({ location: "Hub", status: "PICKED_UP" })).status).toBe(401);
});

test("missing or blank fields", async () => {
  for (const body of [{ status: "PICKED_UP" }, { location: "   ", status: "PICKED_UP" }, { location: "Hub" }, { location: "Hub", status: "picked_up" }]) {
    expect([body, (await post(body)).status]).toEqual([body, 400]);
  }
  expect(await Checkpoint.countDocuments()).toBe(0);
});

test("details are optional but limited", async () => {
  expect((await scan("PICKED_UP", "2027-03-01T10:00:00Z", "Hub", { details: "x".repeat(256) })).status).toBe(400);
  expect((await scan("PICKED_UP", "2027-03-01T10:00:00Z")).body.checkpoints[0].details).toBe("");
});

test("a timestamp without an offset is UTC", async () => {
  expect((await scan("PICKED_UP", "2027-03-01T10:00:00")).body.checkpoints[0].timestamp).toBe("2027-03-01T10:00:00.000Z");
  expect((await scan("IN_TRANSIT", "2027-03-01T09:30:00+00:00")).status).toBe(400);
});

test("offsets are compared as instants", async () => {
  await scan("PICKED_UP", "2027-03-01T10:30:00Z");
  expect((await scan("IN_TRANSIT", "2027-03-01T12:00:00+02:00")).status).toBe(400);
  expect((await scan("IN_TRANSIT", "2027-03-01T13:00:00+02:00")).status).toBe(201);
});

test("deliveredAt is reported in UTC", async () => {
  for (const [i, s] of ["PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY"].entries()) await scan(s, `2027-03-01T0${i}:00:00Z`);
  expect((await scan("DELIVERED", "2027-03-01T12:00:00+02:00")).body.deliveredAt).toBe("2027-03-01T10:00:00.000Z");
});

test("a missing timestamp means now", async () => {
  expect((await scan("PICKED_UP")).status).toBe(201);
  expect((await scan("IN_TRANSIT", "2020-01-01T00:00:00Z")).status).toBe(400);
});

test("a duplicate with different details is still a duplicate", async () => {
  await scan("PICKED_UP", "2027-03-01T10:00:00Z", "Hub", { details: "first" });
  expect((await scan("PICKED_UP", "2027-03-01T10:00:00Z", "Hub", { details: "retry" })).body).toEqual({ error: "Duplicate scan." });
});

test("the same hub later is not a duplicate", async () => {
  await scan("PICKED_UP", "2027-03-01T10:00:00Z");
  await scan("IN_TRANSIT", "2027-03-01T11:00:00Z");
  expect((await scan("IN_TRANSIT", "2027-03-01T12:00:00Z")).status).toBe(201);
});

test("nothing follows DELIVERED", async () => {
  await Package.updateOne({ _id: pkg._id }, { currentStatus: "DELIVERED" });
  for (const s of ["EXCEPTION", "DELIVERED", "OUT_FOR_DELIVERY"]) {
    expect((await scan(s, "2027-03-02T10:00:00Z", s)).body).toEqual({ error: `Cannot go from DELIVERED to ${s}.` });
  }
});

test("EXCEPTION can't skip to DELIVERED", async () => {
  await scan("EXCEPTION", "2027-03-01T10:00:00Z");
  expect((await scan("DELIVERED", "2027-03-01T11:00:00Z")).status).toBe(400);
});

test("checkpoints are listed oldest first", async () => {
  await scan("PICKED_UP", "2027-03-01T10:00:00Z", "A");
  await scan("IN_TRANSIT", "2027-03-01T10:00:00Z", "B");
  await scan("IN_TRANSIT", "2027-03-01T11:00:00Z", "C");
  expect((await as(null).get("/api/packages/EDGE1")).body.checkpoints.map(c => c.location)).toEqual(["A", "B", "C"]);
});
