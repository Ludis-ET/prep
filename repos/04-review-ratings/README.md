# Reviews and Ratings: Repair Submission and Moderation

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

Customers review products and reply to reviews; staff can hide reviews. QA reports:

- A fourth review within a minute still goes through.
- Normal words such as "scampi" are rejected as inappropriate.
- Average ratings come out a tenth too low (2.25 shows as 2.2).
- Every review shows 0 replies.
- Reviewing the same product twice crashes the server.
- Any logged-in user can hide reviews.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit the test assertions in `reviews/tests/test_reviews.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test reviews          # visible tests (6)
python manage.py test reviews -v 2
python manage.py test edge             # edge-case suite (read-only, safe to open)
python manage.py test grader           # hidden grader tests: run these only when you're done
```

## Specification

Every endpoint needs an authenticated user. Hiding a review needs `is_staff` (others get `403`).

### `POST /api/products/<id>/reviews/`: write a review

Body: `{"rating": 1-5, "body": "text"}`. Unknown product → `404`. On success: `201` with the review.

Checks, in this order:

1. `rating` must be an integer from 1 to 5 and `body` must not be blank → otherwise `400`.
2. **Rate limit:** a user may post **at most 3 reviews in any 60 seconds** (across all products).
   A 4th one within the minute → `429` with `{"detail": "Too many reviews. Try again in a minute."}`.
3. **Language filter:** the body is rejected with `400` if it contains any banned word
   (`scam`, `fake`, `spam`, `garbage`) as a **whole word, ignoring case**. Words that merely
   contain a banned word, such as `scampi` or `fakery`, are fine.
4. **One review per product per user:** a second review of the same product → `400`
   with `{"detail": "You already reviewed this product."}`.

### `GET /api/products/<id>/reviews/`

Visible (not hidden) reviews, newest first. Each review: `id, author (username), rating, body,
reply_count, created_at`. `reply_count` is that review's number of replies.

### `POST /api/reviews/<id>/replies/`

Body: `{"body": "text"}` (not blank, else `400`). `201` with `{id, author, body}`. Replying to a hidden or
unknown review → `404`.

### `GET /api/products/<id>/summary/`

`{"count": n, "average": a}` over **visible** reviews only. `average` is rounded **half up** to one
decimal (2.25 → 2.3, 4.35 → 4.4) and is `null` when there are no visible reviews.

### `POST /api/reviews/<id>/hide/` (staff only)

`200` with the review. Already hidden → `400`.
