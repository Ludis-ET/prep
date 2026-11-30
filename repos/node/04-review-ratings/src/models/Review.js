const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, trim: true, required: [true, "Review body is required."] },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
// One review per product per user.
reviewSchema.index({ product: 1, author: 1 }, { unique: true });
// Number of replies, filled in by .populate("replyCount").
reviewSchema.virtual("replyCount", { ref: "Reply", localField: "_id", foreignField: "review", count: true });
reviewSchema.set("toJSON", toJSON);

module.exports = model("Review", reviewSchema);
