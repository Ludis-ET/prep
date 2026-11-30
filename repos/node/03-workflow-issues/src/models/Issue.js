const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const issueSchema = new Schema(
  {
    team: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    number: { type: Number, required: true },
    title: { type: String, required: [true, "Title is required."], maxlength: [200, "Title can be at most 200 characters."] },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: { values: ["backlog", "todo", "in_progress", "done"], message: "Unknown status." },
      default: "todo",
    },
    priority: {
      type: String,
      enum: { values: ["none", "low", "medium", "high", "urgent"], message: "Unknown priority." },
      default: "none",
    },
    assignee: { type: Schema.Types.ObjectId, ref: "User", default: null },
    parent: { type: Schema.Types.ObjectId, ref: "Issue", default: null },
    labels: [{ type: Schema.Types.ObjectId, ref: "Label" }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
// Numbers are unique within a team: ENG-1, ENG-2, ...
issueSchema.index({ team: 1, number: 1 }, { unique: true });
issueSchema.set("toJSON", toJSON);

module.exports = model("Issue", issueSchema);
