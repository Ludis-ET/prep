const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const replySchema = new Schema(
  {
    review: { type: Schema.Types.ObjectId, ref: "Review", required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, trim: true, required: [true, "Reply body is required."] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
replySchema.set("toJSON", toJSON);

module.exports = model("Reply", replySchema);
