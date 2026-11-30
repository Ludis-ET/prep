const { as, makeUser } = require("./helpers");
const Package = require("../src/models/Package");

const URL = "/api/packages/AMZ1001/checkpoints";
let alice, scanner, pkg;
beforeEach(async () => {
  alice = await makeUser("alice");
  scanner = await makeUser("scanner", { isStaff: true });
  pkg = await Package.create({ trackingNumber: "AMZ1001", sender: alice._id, recipientName: "Bob" });
});

const scan = (status, timestamp, location = "Seattle FC") => as(scanner).post(URL).send({ location, status, timestamp });

test("scans move the package along", async () => {
  expect((await scan("PICKED_UP", "2027-01-10T08:00:00Z")).status).toBe(201);
  const res = await scan("IN_TRANSIT", "2027-01-10T12:00:00Z", "Portland Hub");
  expect(res.status).toBe(201);
  expect(res.body.currentStatus).toBe("IN_TRANSIT");
  expect(res.body.checkpoints.map(c => c.location)).toEqual(["Seattle FC", "Portland Hub"]);
});

test("a delivered package can't go back in transit", async () => {
  await Package.updateOne({ _id: pkg._id }, { currentStatus: "DELIVERED" });
  const res = await scan("IN_TRANSIT", "2027-01-11T09:00:00Z");
  expect([res.status, res.body]).toEqual([400, { error: "Cannot go from DELIVERED to IN_TRANSIT." }]);
  expect((await Package.findById(pkg._id)).currentStatus).toBe("DELIVERED");
});

test("a scan older than the latest one is rejected", async () => {
  await scan("PICKED_UP", "2027-01-10T10:00:00Z");
  const res = await scan("IN_TRANSIT", "2027-01-10T09:00:00Z");
  expect([res.status, res.body]).toEqual([400, { error: "Scan is older than the latest checkpoint." }]);
});

test("deliveredAt is the scan time", async () => {
  await Package.updateOne({ _id: pkg._id }, { currentStatus: "OUT_FOR_DELIVERY" });
  const res = await scan("DELIVERED", "2027-01-12T15:30:00Z", "Doorstep");
  expect(res.status).toBe(201);
  expect(res.body.deliveredAt).toBe("2027-01-12T15:30:00.000Z");
});

test("a private package is only visible to its sender", async () => {
  await Package.create({ trackingNumber: "AMZ9999", sender: alice._id, recipientName: "Carol", isPrivate: true });
  expect((await as(null).get("/api/packages/AMZ9999")).status).toBe(403);
  expect((await as(alice).get("/api/packages/AMZ9999")).status).toBe(200);
});

test("a retried scan is rejected as a duplicate", async () => {
  expect((await scan("PICKED_UP", "2027-01-15T12:00:00Z")).status).toBe(201);
  const res = await scan("PICKED_UP", "2027-01-15T12:00:00Z");
  expect([res.status, res.body]).toEqual([400, { error: "Duplicate scan." }]);
});
