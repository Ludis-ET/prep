const { as, makeUser } = require("./helpers");
const Product = require("../src/models/Product");
const Review = require("../src/models/Review");
const Reply = require("../src/models/Reply");

let alice, bob, staff, products;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  staff = await makeUser("mod", { isStaff: true });
  products = await Product.create([1, 2, 3, 4].map(i => ({ name: `Product ${i}` })));
});

const review = (user, product, body = "Solid", rating = 4) =>
  as(user).post(`/api/products/${product.id}/reviews`).send({ rating, body });

test("a 4th review within a minute is rate limited", async () => {
  const codes = [];
  for (const p of products) codes.push((await review(alice, p)).status);
  expect(codes).toEqual([201, 201, 201, 429]);
  expect((await review(alice, products[3])).body).toEqual({ error: "Too many reviews. Try again in a minute." });
});

test("the word filter matches whole words only, every time", async () => {
  const carol = await makeUser("carol");
  const dave = await makeUser("dave");
  expect((await review(bob, products[0], "This is a SCAM")).status).toBe(400);
  expect((await review(carol, products[0], "Total garbage.")).status).toBe(400);
  expect((await review(dave, products[0], "Great scampi pan")).status).toBe(201);
});

test("the average rounds half up", async () => {
  // 13 fours and 7 fives: 87 / 20 = 4.35
  const ratings = [...Array(13).fill(4), ...Array(7).fill(5)];
  const users = await Promise.all(ratings.map((_, i) => makeUser(`rater${i}`)));
  await Review.create(ratings.map((rating, i) => ({ product: products[0]._id, author: users[i]._id, rating, body: "ok" })));
  expect((await as(alice).get(`/api/products/${products[0].id}/summary`)).body).toEqual({ count: 20, average: 4.4 });
});

test("replyCount is per review", async () => {
  const a = await Review.create({ product: products[0]._id, author: alice._id, rating: 5, body: "Great" });
  await Review.create({ product: products[0]._id, author: bob._id, rating: 3, body: "Fine" });
  await Reply.create([{ review: a._id, author: bob._id, body: "Agreed" }, { review: a._id, author: staff._id, body: "Thanks" }]);
  const list = (await as(alice).get(`/api/products/${products[0].id}/reviews`)).body;
  expect(Object.fromEntries(list.map(r => [r.author, r.replyCount]))).toEqual({ alice: 2, bob: 0 });
});

test("a second review of the same product is rejected", async () => {
  expect((await review(alice, products[0])).status).toBe(201);
  const again = await review(alice, products[0], "Changed my mind");
  expect(again.status).toBe(400);
  expect(again.body).toEqual({ error: "You already reviewed this product." });
});

test("only staff can hide reviews", async () => {
  const r = await Review.create({ product: products[0]._id, author: alice._id, rating: 2, body: "Meh" });
  expect((await as(bob).post(`/api/reviews/${r.id}/hide`)).status).toBe(403);
  expect((await Review.findById(r._id)).isHidden).toBe(false);
  const res = await as(staff).post(`/api/reviews/${r.id}/hide`);
  expect(res.status).toBe(200);
  expect(res.body.isHidden).toBe(true);
});
