// Hidden grader tests. Don't open this file until you've finished the task.
const { as, makeUser } = require("../tests/helpers");
const Product = require("../src/models/Product");
const Review = require("../src/models/Review");

let alice, bob, staff, products;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  staff = await makeUser("mod", { isStaff: true });
  products = await Product.create([0, 1, 2, 3, 4, 5].map(i => ({ name: `P${i}` })));
});

const review = (user, product, body = "Solid", rating = 4) =>
  as(user).post(`/api/products/${product.id}/reviews`).send({ rating, body });

test("hidden reviews are left out of the summary", async () => {
  const r = (await review(alice, products[0], "Bad", 1)).body;
  await review(bob, products[0], "Great", 5);
  await as(staff).post(`/api/reviews/${r.id}/hide`);
  expect((await as(bob).get(`/api/products/${products[0].id}/summary`)).body).toEqual({ count: 1, average: 5 });
});

test("hidden reviews are not listed and can't be replied to", async () => {
  const r = (await review(alice, products[1])).body;
  await as(staff).post(`/api/reviews/${r.id}/hide`);
  expect((await as(bob).get(`/api/products/${products[1].id}/reviews`)).body).toEqual([]);
  expect((await as(bob).post(`/api/reviews/${r.id}/replies`).send({ body: "hi" })).status).toBe(404);
});

test("reviews older than a minute don't count towards the limit", async () => {
  for (const p of products.slice(0, 3)) await review(alice, p);
  const later = Date.now() + 61 * 1000;
  jest.spyOn(Date, "now").mockReturnValue(later);
  expect((await review(alice, products[3])).status).toBe(201);
});

test("the rate limit is per user", async () => {
  for (const p of products.slice(0, 3)) await review(alice, p);
  expect((await review(bob, products[0])).status).toBe(201);
  expect((await review(alice, products[4])).status).toBe(429);
});

test("language filter cases", async () => {
  expect((await review(alice, products[0], "This is FAKE.")).status).toBe(400);
  expect((await review(alice, products[0], "garbage")).status).toBe(400);
  expect((await review(alice, products[0], "No fakery here")).status).toBe(201);
});

test("invalid input is rejected", async () => {
  const bodies = [{ rating: 0, body: "x" }, { rating: 6, body: "x" }, { rating: "five", body: "x" }, { rating: 4.5, body: "x" }, { rating: 4, body: "   " }, { body: "x" }];
  for (const b of bodies) expect([b, (await as(bob).post(`/api/products/${products[5].id}/reviews`).send(b)).status]).toEqual([b, 400]);
  expect(await Review.countDocuments()).toBe(0);
});

test("summary without visible reviews", async () => {
  expect((await as(bob).get(`/api/products/${products[4].id}/summary`)).body).toEqual({ count: 0, average: null });
});

test("hiding twice is rejected", async () => {
  const r = (await review(alice, products[2])).body;
  expect((await as(staff).post(`/api/reviews/${r.id}/hide`)).status).toBe(200);
  expect((await as(staff).post(`/api/reviews/${r.id}/hide`)).status).toBe(400);
});
