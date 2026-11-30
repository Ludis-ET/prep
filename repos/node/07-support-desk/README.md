# Support Desk: Repair Tickets and Replies

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

Customers open support tickets and talk to support agents through replies. Agents are users with
`isStaff: true`. The support team reports:

- Creating a ticket returns `201` with an id, but the ticket never shows up in the list.
- Replying to a ticket returns `404 Cannot POST`.
- When an agent replies, the reply shows the customer as its author.
- Closed tickets still show as open after a refresh.
- Customers can see other customers' tickets.
- Replies can still be added to closed tickets.

Fix the backend so it matches the specification.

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

`src/routes` (URL → controller) → `src/controllers` (request handling) → `src/models` (Mongoose
schemas). `src/serializers.js` builds the JSON responses. Shared middleware is in `src/middleware`.

## Specification

Every endpoint needs a user: send the user's id in the `x-user-id` header. A missing or unknown id → `401`.
Errors are JSON: `{"error": "<message>"}`. Validation errors are `400` with
`{"error": "Validation failed.", "errors": {"<field>": "<message>"}}`.

**Who can see a ticket:** its author and any agent (`isStaff`). For anyone else the ticket does not
exist: every endpoint below returns `404` for it, including replies and close. A malformed id is also `404`.

A ticket in a response:

```json
{"id": "6650...", "title": "Order arrived damaged", "description": "", "priority": "high", "status": "open",
 "author": "alice", "replyCount": 2, "createdAt": "2027-01-10T10:00:00.000Z", "closedAt": null}
```

### `POST /api/tickets`

Body: `{"title": "...", "description": "...", "priority": "low" | "normal" | "high"}`.

- `title` is required, not blank (surrounding spaces are trimmed), at most 120 characters → otherwise `400`.
- `description` is optional (default `""`). `priority` is optional (default `"normal"`); any other
  value, including `"HIGH"`, → `400`.
- The author is the requesting user and the status is `open`. Any `author`, `status` or `closedAt`
  in the body is ignored.
- `201` with the **saved** ticket.

### `GET /api/tickets`

The tickets the user can see, newest first: a customer gets only their own, an agent gets all.
Optional `?status=open` or `?status=closed`; any other value → `400`.

### `GET /api/tickets/:id`

The ticket plus `"replies": [{"id", "author", "body", "createdAt"}, ...]`, oldest first.

### `POST /api/tickets/:id/replies`

Body: `{"body": "..."}` (not blank → otherwise `400`). The reply's author is **the user who sends it**.
A closed ticket takes no replies → `400` with `{"error": "Ticket is closed."}`. `201` with the reply.

### `POST /api/tickets/:id/close`

The ticket's author or an agent closes it: `status` becomes `closed` and `closedAt` is set; both must
be saved. Already closed → `400` with `{"error": "Ticket is already closed."}`. `200` with the ticket
(detail shape, including `replies`).
