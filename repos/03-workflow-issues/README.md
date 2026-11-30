# Workflow: Repair Issue and Sub-Issue Creation

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.
(In the reported version a React board sits on top. All the bugs and tests are in the backend.)

Teams track work as issues. Creating an issue or a sub-issue currently fails, so nothing
reaches the board. Fix the backend so creation follows the specification.

## Rules

- Do **not** edit the test assertions in `issues/tests/test_create_issue.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test issues           # visible tests (6)
python manage.py test issues -v 2
python manage.py test grader           # hidden grader tests: run these only when you're done
python manage.py test edge            # edge-case suite (read-only, safe to open)
```

## Specification

All endpoints require an authenticated user.

### `POST /api/issues/`: create an issue

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Surrounding whitespace is trimmed. Missing or blank → `400` with a `title` error. |
| `team` | yes | Team id. Missing or unknown → `400`. |
| `description` | no | Defaults to `""`. |
| `status` | no | `backlog`, `todo`, `in_progress` or `done`. Defaults to `todo`. |
| `priority` | no | `none`, `low`, `medium`, `high` or `urgent`. Defaults to `none`. |
| `assignee` | no | User id. |
| `parent` | no | Issue id. Makes this a **sub-issue**. The parent must exist and belong to the **same team**; otherwise `400` with a `parent` error. |
| `labels` | no | List of label ids. All must exist. |

Rules:

1. **Identifier.** Every issue gets `number` = (highest number already used in that team) + 1,
   starting at 1. Its identifier is `<TEAM KEY>-<number>`, for example `ENG-1`, `ENG-2`, `DES-1`.
   Each team counts separately. Sub-issues take the next number in the same sequence.
2. **All or nothing.** If anything fails, no issue and no activity entry is saved.
3. **Activity log.** Each creation writes one `Activity` with `verb="created"`, `actor` = the
   requesting user, and `message="<username> created <identifier>"`.
4. **Response.** `201` with the **saved** issue in `IssueSerializer` shape:
   `id, identifier, number, title, description, status, priority, team (key), assignee (username),
   parent (identifier or null), labels (names), sub_issues (identifiers), created_at`.

### `GET /api/issues/?team=<KEY>`

Issues, optionally filtered by team key.

### `GET /api/issues/<identifier>/`

One issue, for example `/api/issues/ENG-1/`, including its `sub_issues`. Unknown → `404`.
