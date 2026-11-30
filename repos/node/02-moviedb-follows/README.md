# MovieDB: Repair Follows and Notifications

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

Users can follow actors and should get a notification when a movie starring someone they follow is
**published**. QA reports:

- Following an actor returns `201`, but the actor never shows up in "Following".
- Unfollowing removes other people's follows too.
- Followers who follow two actors in a new movie get only one notification, and the text reads
  "undefined has a new movie".
- The unread badge endpoint returns `404`.
- Marking a notification as read returns it still unread, and works on other people's notifications.
- Non-admins can publish movies.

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

`src/routes/index.js` (every URL, in order) → `src/controllers` (`follows`, `admin`, `notifications`) →
`src/services/notify.js` (who gets notified) → `src/models`. `src/serializers.js` builds the JSON.

## Specification

Every endpoint needs a user: send the user's id in the `x-user-id` header (missing or unknown → `401`).
Admin endpoints need `isStaff: true` (others get `403`). Errors are `{"error": "<message>"}`.
Unknown or malformed ids → `404`.

### Follows

| Method & path | Behaviour |
|---|---|
| `POST /api/actors/:id/follow` | `201` with the actor `{id, name}`, and the follow is saved. Already following → `400`, and no duplicate is created. |
| `DELETE /api/actors/:id/follow` | `204`; removes **only the current user's** follow. Not following → `400`. |
| `GET /api/me/following` | The actors the current user follows, `[{id, name}]`, sorted by name. |

### Movie launches (admin)

| Method & path | Behaviour |
|---|---|
| `POST /api/admin/movies` `{"title", "actorIds": [..]}` | `201` with `{id, title, actors: [{id, name}], isPublished: false}`. Nobody is notified yet. A missing title or an unknown actor → `400`. |
| `POST /api/admin/movies/:id/publish` | `200` with the movie; publishes it and notifies followers. Already published → `400`, and no new notifications. |

When a movie is published, every user who follows an actor in it gets **one notification per followed
actor** in that movie. Message text: `"<actor name> has a new movie: <movie title>"`.

### Notifications (always the current user's own)

| Method & path | Behaviour |
|---|---|
| `GET /api/me/notifications` | `{"unreadCount": n, "results": [...]}`, newest first. Each result: `{id, message, movie: {id, title}, actor: {id, name}, isRead, createdAt}`. |
| `GET /api/me/notifications/unread-count` | `{"unreadCount": n}`: the number of **unread** notifications. |
| `GET /api/me/notifications/:id` | One notification. Another user's → `404`. |
| `POST /api/me/notifications/:id/read` | Marks **that one** notification as read and returns it (now `isRead: true`). Another user's → `404`. Reading it again is harmless. |
