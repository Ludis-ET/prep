# Support Desk: Repair Tickets and Replies

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

Customers open support tickets and talk to support agents through replies. Agents are users with
`is_staff`. The support team reports:

- Creating a ticket returns `201`, but the ticket never shows up in the list.
- Replying to a ticket returns `405 Method Not Allowed`.
- When an agent replies, the reply shows the customer as its author.
- Closed tickets still show as open after a refresh.
- Customers can see other customers' tickets.
- Replies can still be added to closed tickets.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit the test assertions in `tickets/tests/test_tickets.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test tickets          # visible tests (6)
python manage.py test tickets -v 2
python manage.py test edge             # edge-case suite (read-only, safe to open)
python manage.py test grader           # hidden grader tests: run these only when you're done
```

## Specification

Every endpoint needs an authenticated user (`403` otherwise).

**Who can see a ticket:** its author and any agent (`is_staff`). For anyone else the ticket does not
exist: every endpoint below returns `404` for it, including replies and close.

A ticket in a response:

```json
{"id": 1, "title": "Order arrived damaged", "description": "", "priority": "high", "status": "open",
 "author": "alice", "reply_count": 2, "created_at": "...", "closed_at": null}
```

### `POST /api/tickets/`

Body: `{"title": "...", "description": "...", "priority": "low" | "normal" | "high"}`.

- `title` is required, not blank, at most 120 characters → otherwise `400`.
- `description` is optional (default `""`). `priority` is optional (default `"normal"`); any other
  value, including `"HIGH"`, → `400`.
- The author is the requesting user and the status is `open`. Any `author`, `status` or `closed_at`
  in the body is ignored.
- `201` with the saved ticket (it has an `id`).

### `GET /api/tickets/`

The tickets the user can see, newest first: a customer gets only their own, an agent gets all.
Optional `?status=open` or `?status=closed`; any other value → `400`.

### `GET /api/tickets/<id>/`

The ticket plus `"replies": [{"id", "author", "body", "created_at"}, ...]`, oldest first.

### `POST /api/tickets/<id>/replies/`

Body: `{"body": "..."}` (not blank → otherwise `400`). The reply's author is **the user who sends it**.
A closed ticket takes no replies → `400` with `{"detail": "Ticket is closed."}`. `201` with the reply.

### `POST /api/tickets/<id>/close/`

The ticket's author or an agent closes it: `status` becomes `closed` and `closed_at` is set; both must
be saved. Already closed → `400` with `{"detail": "Ticket is already closed."}`. `200` with the ticket
(detail shape).
