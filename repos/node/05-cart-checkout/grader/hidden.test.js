// Hidden grader tests. Don't open this file until you've finished the task.
const { as, makeUser } = require("../tests/helpers");
const Item = require("../src/models/Item");
const Coupon = require("../src/models/Coupon");
const Cart = require("../src/models/Cart");
const Order = require("../src/models/Order");

let user, book, cable;
beforeEach(async () => {
  user = await makeUser("grader");
  [book, cable] = await Item.create([
    { title: "Algorithms", priceCents: 5000, stock: 5 },
    { title: "USB Cable", priceCents: 1500, stock: 10 },
  ]);
  await Coupon.create([
    { code: "SAVE10", type: "fixed", amountCents: 1000, minSpendCents: 3000 },
    { code: "OLD20", type: "percent", percent: 20, isActive: false },
    { code: "FREE", type: "percent", percent: 100 },
  ]);
});

const add = (item, quantity = 1) => as(user).post("/api/cart/items").send({ itemId: item.id, quantity });
const coupon = code => as(user).post("/api/cart/coupon").send({ code });
const cart = async () => (await as(user).get("/api/cart")).body;

test("an inactive coupon is rejected", async () => {
  await add(book);
  const res = await coupon("old20");
  expect([res.status, res.body]).toEqual([400, { error: "Invalid coupon." }]);
  expect(await cart()).toMatchObject({ coupon: null, total: "50.00" });
});

test("an invalid coupon keeps the current one", async () => {
  await add(book);
  await coupon("SAVE10");
  expect((await coupon("NOPE")).status).toBe(400);
  expect((await cart()).coupon).toBe("SAVE10");
});

test("a failed checkout changes nothing", async () => {
  await add(book, 2);
  await add(cable, 11);
  await coupon("SAVE10");
  const res = await as(user).post("/api/cart/checkout");
  expect([res.status, res.body]).toEqual([400, { error: "Not enough stock for USB Cable." }]);
  expect((await Item.findById(book._id)).stock).toBe(5);
  expect((await Item.findById(cable._id)).stock).toBe(10);
  expect(await Order.countDocuments()).toBe(0);
  const c = await cart();
  expect([c.items.map(i => [i.title, i.quantity]), c.coupon]).toEqual([[["Algorithms", 2], ["USB Cable", 11]], "SAVE10"]);
});

test("min spend is inclusive", async () => {
  await add(cable, 2);
  await coupon("SAVE10");
  expect(await cart()).toMatchObject({ discount: "10.00", total: "20.00" });
});

test("a coupon starts to apply when the subtotal reaches min spend", async () => {
  await add(cable);
  expect((await coupon("SAVE10")).status).toBe(200);
  expect((await cart()).discount).toBe("0.00");
  await add(cable);
  expect((await cart()).discount).toBe("10.00");
});

test("the order records the discount and the coupon is cleared", async () => {
  await add(book);
  await coupon("SAVE10");
  const res = (await as(user).post("/api/cart/checkout")).body;
  expect([res.total, res.discount]).toEqual(["40.00", "10.00"]);
  expect((await Cart.findOne({ user: user._id })).coupon).toBeNull();
});

test("a 100% coupon", async () => {
  await add(book, 3);
  await coupon("free");
  expect(await cart()).toMatchObject({ discount: "150.00", total: "0.00" });
});

test("adding the same item twice adds up", async () => {
  await add(cable, 2);
  const res = await add(cable, 3);
  expect([res.status, res.body.quantity]).toEqual([201, 5]);
  expect((await cart()).items).toHaveLength(1);
});

test("bad lines are rejected", async () => {
  expect((await add(book, -1)).status).toBe(400);
  expect((await as(user).post("/api/cart/items").send({ itemId: "665000000000000000000000" })).status).toBe(404);
  expect((await as(user).post("/api/cart/checkout")).status).toBe(400);
});
