const Issue = require("../models/Issue");
const Team = require("../models/Team");
const { HttpError } = require("../middleware/errors");
const { createIssue, present } = require("../services/issues");

// POST /api/issues
async function create(req, res) {
  const issue = await createIssue(req.user, req.body);
  res.status(201).json(await present(issue));
}

// GET /api/issues?team=KEY
async function list(req, res) {
  const filter = {};
  if (req.query.team) {
    // ?team= is a team key such as ENG; the issue stores the team's id.
    const team = await Team.findOne({ key: req.query.team });
    if (!team) return res.json([]);
    filter.team = team._id;
  }
  const issues = await Issue.find(filter);
  const shaped = await Promise.all(issues.map(present));
  shaped.sort((a, b) => a.team.localeCompare(b.team) || a.number - b.number);
  res.json(shaped);
}

// GET /api/issues/:identifier, e.g. /api/issues/ENG-1
async function show(req, res) {
  const match = /^([A-Z][A-Z0-9]*)-(\d+)$/.exec(req.params.identifier);
  const team = match && (await Team.findOne({ key: match[1] }));
  const issue = team && (await Issue.findOne({ team: team._id, number: Number(match[2]) }));
  if (!issue) throw new HttpError(404, "Issue not found.");
  res.json(await present(issue));
}

module.exports = { create, list, show };
