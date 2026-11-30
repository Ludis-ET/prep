const Review = require("../models/Review");

// { count, average } over a product's reviews; average has one decimal, or null with no reviews.
async function productSummary(productId) {
  const [row] = await Review.aggregate([
    { $match: { product: productId, isHidden: false } },
    { $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$rating" } } },
  ]);
  if (!row) return { count: 0, average: null };
  // Round half up from the integer total: toFixed() trips over binary floats (4.35.toFixed(1) is "4.3").
  return { count: row.count, average: Math.round((row.total * 10) / row.count) / 10 };
}

module.exports = { productSummary };
