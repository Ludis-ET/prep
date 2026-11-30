const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const ticketSchema = new Schema(
  {
    title: {
      type: String,
      trim: true,
      required: [true, "Title is required."],
      maxlength: [120, "Title can be at most 120 characters."],
    },
    description: { type: String, trim: true, default: "" },
    priority: {
      type: String,
      enum: { values: ["low", "normal", "high"], message: "Priority must be low, normal or high." },
      default: "normal",
    },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    closedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
ticketSchema.set("toJSON", toJSON);

module.exports = model("Ticket", ticketSchema);
