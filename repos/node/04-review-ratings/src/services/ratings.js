const Review = require("../models/Review");

// { count, average } over a product's reviews; average has one decimal, or null with no reviews.
async function productSummary(productId) {
  const [row] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
  ]);
  if (!row) return { count: 0, average: null };
  return { count: row.count, average: Number(row.average.toFixed(1)) };
}

module.exports = { productSummary };
