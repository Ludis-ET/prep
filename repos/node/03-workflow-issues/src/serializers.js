const identifier = issue => `${issue.team.key}-${issue.number}`;

// `team`, `assignee`, `labels` and `parent` (with its `team`) must be populated; subIssues too (with `team`).
function issueJSON(issue, subIssues = []) {
  return {
    id: String(issue._id),
    identifier: identifier(issue),
    number: issue.number,
    title: issue.title,
    description: issue.description,
    status: issue.status,
    priority: issue.priority,
    team: issue.team.key,
    assignee: issue.assignee ? issue.assignee.username : null,
    parent: issue.parent ? identifier(issue.parent) : null,
    labels: issue.labels.map(l => l.name),
    subIssues: subIssues.map(identifier),
    createdAt: issue.createdAt,
  };
}

module.exports = { identifier, issueJSON };
