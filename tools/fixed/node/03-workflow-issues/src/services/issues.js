const mongoose = require("mongoose");
const Team = require("../models/Team");
const Label = require("../models/Label");
const Issue = require("../models/Issue");
const Activity = require("../models/Activity");
const User = require("../models/User");
const { HttpError } = require("../middleware/errors");
const { issueJSON } = require("../serializers");

const invalid = (field, message) => new HttpError(400, "Validation failed.", { [field]: message });

async function loadRef(Model, id, field, name) {
  if (!mongoose.isValidObjectId(id)) throw invalid(field, `${name} must be an id.`);
  const doc = await Model.findById(id);
  if (!doc) throw invalid(field, `Unknown ${name.toLowerCase()}.`);
  return doc;
}

// Next number in the team: highest number used so far + 1, starting at 1.
async function nextNumber(team) {
  const last = await Issue.findOne({ team: team._id }).sort({ number: -1 });
  return last ? last.number + 1 : 1;
}

async function createIssue(user, body) {
  const { title, team: teamId, parent: parentId, labels: labelIds = [], assignee: assigneeId, description, status, priority } = body;
  if (typeof title !== "string" || !title.trim()) throw invalid("title", "Title is required.");
  if (teamId === undefined) throw invalid("team", "Team is required.");
  const team = await loadRef(Team, teamId, "team", "Team");
  const assignee = assigneeId == null ? null : await loadRef(User, assigneeId, "assignee", "Assignee");
  let parent = null;
  if (parentId != null) {
    parent = await loadRef(Issue, parentId, "parent", "Parent");
    if (!parent.team.equals(team._id)) throw invalid("parent", "Parent must belong to the same team.");
  }

  // Check everything before saving anything (all or nothing).
  if (!Array.isArray(labelIds)) throw invalid("labels", "labels must be a list of label ids.");
  const wanted = [...new Set(labelIds.map(String))];
  const labels = await Label.find({ _id: { $in: wanted.filter(id => mongoose.isValidObjectId(id)) } });
  if (labels.length !== wanted.length) throw invalid("labels", "Unknown label.");

  const issue = new Issue({
    title: title.trim(),
    description,
    status,
    priority,
    team: team._id,
    number: await nextNumber(team),
    assignee,
    parent: parent ? parent._id : null,
    labels: labels.map(l => l._id),
    createdBy: user._id,
  });
  await issue.save();

  await Activity.create({ issue: issue._id, actor: user._id, verb: "created", message: `${user.username} created ${team.key}-${issue.number}` });
  return issue;
}

// Full response shape for one issue, including its sub-issues.
async function present(issue) {
  await issue.populate(["team", "assignee", "labels", { path: "parent", populate: "team" }]);
  const subIssues = await Issue.find({ parent: issue._id }).populate("team").sort({ number: 1 });
  return issueJSON(issue, subIssues);
}

module.exports = { createIssue, present };
