# Workflow: Repair Issue and Sub-Issue Creation

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.
(In the reported version a React board sits on top. All the bugs and tests are in the back end.)

Teams track work as issues. Creating an issue or a sub-issue is broken, so nothing useful reaches the
board. QA reports:

- A new issue comes back without its identifier (`ENG-1`) and with the team as a raw id.
- The third issue in a team crashes the server (500).
- An issue titled with only spaces is accepted.
- Sub-issues are always rejected with "Parent must belong to the same team", even when it does.
- The activity log says `{ _id: new ObjectId(...` instead of the user's name.
- An unknown label is rejected, but the issue is created anyway.
- Filtering the list by team (`?team=ENG`) fails.

Fix the backend so creation follows the specification.

## Rules

- Do **not** edit anything in `tests/` or this README.
- You may change any other file. The models are correct.

## Run the tests

```bash
npm test               # visible tests (6)
npm run test:edge      # edge-case suite (read-only, safe to open)
npm run test:grader    # hidden grader tests: run these only when you're done
```

The tests start an in-memory MongoDB by themselves; you don't need a database running.

## Project layout

`src/routes` → `src/controllers/issues.js` → `src/services/issues.js` (validation, numbering, creation,
activity log, response shape) → `src/models`. `src/serializers.js` builds the issue JSON.

## Specification

Every endpoint needs a user: send the user's id in the `x-user-id` header (missing or unknown → `401`).
Errors are `{"error": "<message>"}`; validation errors are `400` with
`{"error": "Validation failed.", "errors": {"<field>": "<message>"}}`.

### `POST /api/issues`: create an issue

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Surrounding whitespace is trimmed. Missing or blank → `400` with a `title` error. At most 200 characters. |
| `team` | yes | Team id. Missing, malformed or unknown → `400` with a `team` error. |
| `description` | no | Defaults to `""`. |
| `status` | no | `backlog`, `todo`, `in_progress` or `done`. Defaults to `todo`. |
| `priority` | no | `none`, `low`, `medium`, `high` or `urgent`. Defaults to `none`. |
| `assignee` | no | User id. Unknown → `400` with an `assignee` error. |
| `parent` | no | Issue id. Makes this a **sub-issue**. The parent must exist and belong to the **same team**; otherwise `400` with a `parent` error. `null` means no parent. |
| `labels` | no | List of label ids. All must exist (`400` with a `labels` error otherwise). A repeated id counts once. |

Rules:

1. **Identifier.** Every issue gets `number` = (highest number already used in that team) + 1, starting
   at 1. Its identifier is `<TEAM KEY>-<number>`, for example `ENG-1`, `ENG-2`, `DES-1`. Each team counts
   separately. Sub-issues take the next number in the same sequence.
2. **All or nothing.** If anything is invalid, no issue and no activity entry is saved, and no number
   is used up.
3. **Activity log.** Each creation writes one `Activity` with `verb: "created"`, `actor` = the requesting
   user, and `message: "<username> created <identifier>"`.
4. **Response.** `201` with the **saved** issue:
   `{id, identifier, number, title, description, status, priority, team (key), assignee (username or null),
   parent (identifier or null), labels (names), subIssues (identifiers), createdAt}`.

### `GET /api/issues?team=<KEY>`

Issues in the same shape, sorted by team key and then number. With `?team=ENG`, only that team's issues;
an unknown key gives `[]`.

### `GET /api/issues/:identifier`

One issue, for example `/api/issues/ENG-1`, including its `subIssues`. Unknown or malformed → `404`.
