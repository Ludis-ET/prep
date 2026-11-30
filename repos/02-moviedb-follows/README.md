# MovieDB: Repair Follows and Notifications

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

Users can follow actors and should get a notification when a movie starring someone they
follow is **published**. QA reports:

- Following an actor returns `201`, but the actor never shows up in "Following".
- Unfollowing sometimes removes other people's follows.
- Admins can't publish movies, and followers never get notified about new movies.
- The unread badge count is wrong, and reading one notification changes other users' badges.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit the test assertions in `catalog/tests/test_follows.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test catalog          # visible tests (6)
python manage.py test catalog -v 2
python manage.py test grader           # hidden grader tests: run these only when you're done
python manage.py test edge            # edge-case suite (read-only, safe to open)
```

## Specification

Every endpoint requires an authenticated user. Admin endpoints require `is_staff`
(non-admins get `403`).

### Follows

| Method & path | Behaviour |
|---|---|
| `POST /api/actors/<id>/follow/` | `201` and the follow is saved. Unknown actor → `404`. Already following → `400`, and no duplicate is created. |
| `DELETE /api/actors/<id>/follow/` | `204`; removes **only the current user's** follow. Not following → `400`. |
| `GET /api/me/following/` | List of actors the current user follows, `[{id, name}]`, sorted by name. |

### Movie launches (admin)

| Method & path | Behaviour |
|---|---|
| `POST /api/admin/movies/` `{"title", "actor_ids": [..]}` | `201`; creates an **unpublished** movie. Nobody is notified yet. |
| `POST /api/admin/movies/<id>/publish/` | `200`; publishes the movie and notifies followers. Already published → `400`, no new notifications. |

When a movie is published, every user who follows an actor in it gets **one notification per
followed actor** in that movie. Message text: `"<actor name> has a new movie: <movie title>"`.

### Notifications (always scoped to the current user)

| Method & path | Behaviour |
|---|---|
| `GET /api/me/notifications/` | `{"unread_count": n, "results": [...]}`, newest first. Each result has `id, message, movie, actor, is_read, created_at`. |
| `GET /api/me/notifications/unread-count/` | `{"unread_count": n}`: the number of **unread** notifications. |
| `POST /api/me/notifications/<id>/read/` | Marks **that one** notification as read. Another user's notification → `404`. |
