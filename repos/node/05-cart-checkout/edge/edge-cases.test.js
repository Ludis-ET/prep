// Edge cases for the cart API. Every rule here comes from README.md.
const { as, makeUser } = require("../tests/helpers");
const Item = require("../src/models/Item");
const Coupon = require("../src/models/Coupon");

let alice, bob, pen, mug, book;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  [pen, mug, book] = await Item.create([
    { title: "Pen", priceCents: 10, stock: 4 },
    { title: "Mug", priceCents: 2999, stock: 2 },
    { title: "Algorithms", priceCents: 5000, stock: 5 },
  ]);
  await Coupon.create([
    { code: "SAVE10", type: "fixed", amountCents: 1000, minSpendCents: 3000 },
    { code: "PROMO15", type: "percent", percent: 15 },
    { code: "TENNER", type: "fixed", amountCents: 5000 },
  ]);
});

const add = body => as(alice).post("/api/cart/items").send(body);
const coupon = code => as(alice).post("/api/cart/coupon").send({ code });
const cart = async () => (await as(alice).get("/api/cart")).body;

test("quantity defaults to one", async () => {
  expect((await add({ itemId: pen.id })).body.quantity).toBe(1);
});

test("a string of digits is accepted", async () => {
  expect((await add({ itemId: pen.id, quantity: "3" })).body.quantity).toBe(3);
});

test("bad quantities", async () => {
  for (const q of [-1, 2.5, null, "", "1e3", "2.0"]) expect([q, (await add({ itemId: pen.id, quantity: q })).status]).toEqual([q, 400]);
  expect((await cart()).items).toEqual([]);
});

test("bad item ids", async () => {
  expect((await add({ quantity: 1 })).status).toBe(400);
  expect((await add({ itemId: "abc" })).status).toBe(404);
  expect((await add({ itemId: "665000000000000000000000" })).status).toBe(404);
});

test("a coupon with tabs and mixed case", async () => {
  await add({ itemId: book.id });
  expect((await coupon("\tPrOmO15  ")).body).toEqual({ coupon: "PROMO15" });
});

test("a blank or missing coupon", async () => {
  expect((await coupon("   ")).status).toBe(400);
  expect((await as(alice).post("/api/cart/coupon").send({})).status).toBe(400);
});

test("a second coupon replaces the first", async () => {
  await add({ itemId: book.id });
  await coupon("SAVE10");
  await coupon("PROMO15");
  expect(await cart()).toMatchObject({ coupon: "PROMO15", discount: "7.50" });
});

test("one cent below min spend", async () => {
  await add({ itemId: mug.id });
  await coupon("SAVE10");
  expect(await cart()).toMatchObject({ discount: "0.00", total: "29.99" });
});

test("a fixed discount equal to the subtotal", async () => {
  await add({ itemId: book.id });
  await coupon("TENNER");
  expect(await cart()).toMatchObject({ discount: "50.00", total: "0.00" });
});

test("a percent of a tiny amount", async () => {
  await add({ itemId: pen.id });
  await coupon("PROMO15");
  expect(await cart()).toMatchObject({ discount: "0.02", total: "0.08" });
});

test("buying the last units", async () => {
  await add({ itemId: mug.id, quantity: 2 });
  expect((await as(alice).post("/api/cart/checkout")).status).toBe(201);
  expect((await Item.findById(mug._id)).stock).toBe(0);
});

test("one more than the stock", async () => {
  await add({ itemId: pen.id, quantity: 5 });
  expect((await as(alice).post("/api/cart/checkout")).body).toEqual({ error: "Not enough stock for Pen." });
});

test("stock is checked against the combined quantity", async () => {
  await add({ itemId: mug.id, quantity: 1 });
  await add({ itemId: mug.id, quantity: 2 });
  expect((await as(alice).post("/api/cart/checkout")).status).toBe(400);
});

test("checking out twice", async () => {
  await add({ itemId: pen.id });
  expect((await as(alice).post("/api/cart/checkout")).status).toBe(201);
  expect((await as(alice).post("/api/cart/checkout")).body).toEqual({ error: "Cart is empty." });
});

test("carts are per user", async () => {
  await add({ itemId: book.id, quantity: 2 });
  expect((await as(bob).get("/api/cart")).body.items).toEqual([]);
  expect((await cart()).subtotal).toBe("100.00");
});

test("lines keep the order they were added in", async () => {
  for (const item of [mug, pen, book]) await add({ itemId: item.id });
  expect((await cart()).items.map(i => i.title)).toEqual(["Mug", "Pen", "Algorithms"]);
});

test("anonymous requests are rejected", async () => {
  expect((await as(null).get("/api/cart")).status).toBe(401);
});
