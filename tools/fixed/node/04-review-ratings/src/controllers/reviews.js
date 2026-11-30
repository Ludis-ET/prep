const Product = require("../models/Product");
const Review = require("../models/Review");
const Reply = require("../models/Reply");
const findOr404 = require("../utils/findOr404");
const { HttpError } = require("../middleware/errors");
const { isClean } = require("../services/moderation");
const rateLimiter = require("../services/rateLimiter");
const { productSummary } = require("../services/ratings");
const { reviewJSON, replyJSON } = require("../serializers");

// GET /api/products/:id/reviews
async function list(req, res) {
  const product = await findOr404(Product, req.params.id, "Product not found.");
  const reviews = await Review.find({ product: product._id, isHidden: false })
    .populate(["author", "replyCount"])
    .sort({ createdAt: -1, _id: -1 });
  res.json(reviews.map(r => reviewJSON(r)));
}

// POST /api/products/:id/reviews
async function create(req, res) {
  const product = await findOr404(Product, req.params.id, "Product not found.");
  const { rating, body } = req.body;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, "Rating must be a whole number from 1 to 5.");
  if (typeof body !== "string" || !body.trim()) throw new HttpError(400, "Review body is required.");

  const key = String(req.user._id);
  if (rateLimiter.isLimited(key)) throw new HttpError(429, "Too many reviews. Try again in a minute.");
  if (!isClean(body)) throw new HttpError(400, "Review contains inappropriate language.");
  if (await Review.exists({ product: product._id, author: req.user._id })) {
    throw new HttpError(400, "You already reviewed this product.");
  }

  const review = await Review.create({ product: product._id, author: req.user._id, rating, body });
  rateLimiter.record(key);
  await review.populate("author");
  res.status(201).json(reviewJSON(review, 0));
}

// GET /api/products/:id/summary
async function summary(req, res) {
  const product = await findOr404(Product, req.params.id, "Product not found.");
  res.json(await productSummary(product._id));
}

// POST /api/reviews/:id/replies
async function reply(req, res) {
  const review = await findOr404(Review, req.params.id, "Review not found.");
  if (review.isHidden) throw new HttpError(404, "Review not found.");
  const created = await Reply.create({ review: review._id, author: req.user._id, body: req.body.body });
  await created.populate("author");
  res.status(201).json(replyJSON(created));
}

// POST /api/reviews/:id/hide (staff only)
async function hide(req, res) {
  const review = await findOr404(Review, req.params.id, "Review not found.");
  if (review.isHidden) throw new HttpError(400, "Already hidden.");
  review.isHidden = true;
  await review.save();
  await review.populate(["author", "replyCount"]);
  res.json(reviewJSON(review));
}

module.exports = { list, create, summary, reply, hide };
