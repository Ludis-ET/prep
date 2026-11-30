// Edge cases for the reviews API. Every rule here comes from README.md.
const { as, makeUser } = require("../tests/helpers");
const Product = require("../src/models/Product");

let alice, bob, p, q;
beforeEach(async () => {
  alice = await makeUser("alice");
  bob = await makeUser("bob");
  [p, q] = await Product.create([{ name: "Kettle" }, { name: "Toaster" }]);
});

const review = (user, product, body = "Solid", rating = 4) =>
  as(user).post(`/api/products/${product.id}/reviews`).send({ rating, body });

async function summaryOf(ratings) {
  for (const [i, rating] of ratings.entries()) await review(await makeUser(`r${i}`), p, "ok", rating);
  return (await as(alice).get(`/api/products/${p.id}/summary`)).body;
}

test("unknown or malformed product is 404", async () => {
  for (const id of ["665000000000000000000000", "nope"]) {
    expect((await as(alice).post(`/api/products/${id}/reviews`).send({ rating: 3, body: "x" })).status).toBe(404);
    expect((await as(alice).get(`/api/products/${id}/summary`)).status).toBe(404);
    expect((await as(alice).get(`/api/products/${id}/reviews`)).status).toBe(404);
  }
});

test("anonymous requests are rejected", async () => {
  expect((await as(null).get(`/api/products/${p.id}/reviews`)).status).toBe(401);
});

test("rounding 4.3 stays 4.3", async () => {
  expect((await summaryOf([4, 4, 4, 4, 4, 5, 5, 4, 5, 4, 4, 5, 4, 4, 4, 5, 4, 5, 4, 4])).average).toBe(4.3);
});

test("rounding 1.15 goes up to 1.2", async () => {
  expect((await summaryOf([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2])).average).toBe(1.2);
});

test("a repeating decimal", async () => {
  expect((await summaryOf([4, 4, 5])).average).toBe(4.3);
});

test("a single review", async () => {
  expect(await summaryOf([3])).toEqual({ count: 1, average: 3 });
});

test("exactly three reviews are allowed", async () => {
  const more = await Product.create([{ name: "A" }, { name: "B" }, { name: "C" }]);
  const codes = [];
  for (const x of more) codes.push((await review(bob, x)).status);
  expect(codes).toEqual([201, 201, 201]);
});

test("rejected reviews don't use up the rate limit", async () => {
  for (let i = 0; i < 3; i++) expect((await review(alice, p, "spam spam")).status).toBe(400);
  const third = await Product.create({ name: "Blender" });
  const codes = [];
  for (const x of [p, q, third]) codes.push((await review(alice, x)).status);
  expect(codes).toEqual([201, 201, 201]);
});

test("a banned word next to punctuation", async () => {
  expect((await review(alice, p, "(scam)")).status).toBe(400);
  expect((await review(alice, p, "scam-free? no: scammer")).status).toBe(400);
});

test("banned words inside other words are fine", async () => {
  expect((await review(alice, p, "Spammy-looking box, but a great scampi pan")).status).toBe(201);
});

test("the filter gives the same answer on repeated calls", async () => {
  const users = await Promise.all(["u1", "u2", "u3", "u4"].map(n => makeUser(n)));
  const codes = [];
  for (const u of users) codes.push((await review(u, p, "fake fake fake")).status);
  expect(codes).toEqual([400, 400, 400, 400]);
});

test("reviews are newest first", async () => {
  await review(alice, p, "first");
  await review(bob, p, "second");
  expect((await as(alice).get(`/api/products/${p.id}/reviews`)).body.map(r => r.body)).toEqual(["second", "first"]);
});

test("a blank reply and an unknown review", async () => {
  const r = (await review(alice, p)).body;
  expect((await as(bob).post(`/api/reviews/${r.id}/replies`).send({ body: " " })).status).toBe(400);
  expect((await as(bob).post("/api/reviews/665000000000000000000000/replies").send({ body: "hi" })).status).toBe(404);
});

test("reply shape", async () => {
  const r = (await review(alice, p)).body;
  const reply = await as(bob).post(`/api/reviews/${r.id}/replies`).send({ body: "Thanks!" });
  expect(reply.status).toBe(201);
  expect(reply.body).toMatchObject({ author: "bob", body: "Thanks!" });
});
