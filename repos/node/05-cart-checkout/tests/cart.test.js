const { as, makeUser } = require("./helpers");
const Item = require("../src/models/Item");
const Coupon = require("../src/models/Coupon");
const Order = require("../src/models/Order");

let alice, book, cable, lamp;
beforeEach(async () => {
  alice = await makeUser("alice");
  [book, cable, lamp] = await Item.create([
    { title: "Algorithms", priceCents: 5000, stock: 5 },
    { title: "USB Cable", priceCents: 1500, stock: 10 },
    { title: "Lamp", priceCents: 2030, stock: 3 },
  ]);
  await Coupon.create([
    { code: "SAVE10", type: "fixed", amountCents: 1000, minSpendCents: 3000 },
    { code: "PROMO15", type: "percent", percent: 15, minSpendCents: 2000 },
    { code: "BIG100", type: "fixed", amountCents: 10000 },
  ]);
});

const add = (item, quantity = 1) => as(alice).post("/api/cart/items").send({ itemId: item.id, quantity });
const cart = async () => (await as(alice).get("/api/cart")).body;

test("quantity must be a positive whole number", async () => {
  expect((await add(book, 0)).status).toBe(400);
  expect((await add(book, "two")).status).toBe(400);
  expect((await cart()).items).toEqual([]);
});

test("coupon codes ignore case and spaces", async () => {
  await add(book);
  expect((await as(alice).post("/api/cart/coupon").send({ code: " save10 " })).status).toBe(200);
  expect(await cart()).toMatchObject({ coupon: "SAVE10", discount: "10.00", total: "40.00" });
});

test("a percent discount is rounded half up to the cent and adds up", async () => {
  await add(lamp);
  await as(alice).post("/api/cart/coupon").send({ code: "PROMO15" });
  expect(await cart()).toMatchObject({ subtotal: "20.30", discount: "3.05", total: "17.25" });
});

test("a discount can't make the total negative", async () => {
  await add(cable);
  await as(alice).post("/api/cart/coupon").send({ code: "BIG100" });
  expect(await cart()).toMatchObject({ discount: "15.00", total: "0.00" });
});

test("checking out more than the stock is rejected", async () => {
  await add(book, 10);
  const res = await as(alice).post("/api/cart/checkout");
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: "Not enough stock for Algorithms." });
  expect(await Order.countDocuments()).toBe(0);
  expect((await Item.findById(book._id)).stock).toBe(5);
});

test("a successful checkout updates stock and empties the cart", async () => {
  await add(book, 2);
  const res = await as(alice).post("/api/cart/checkout");
  expect(res.status).toBe(201);
  expect(res.body.total).toBe("100.00");
  expect((await Item.findById(book._id)).stock).toBe(3);
  expect((await cart()).items).toEqual([]);
});
