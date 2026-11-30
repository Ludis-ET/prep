# Reviews and Ratings: Repair Submission and Moderation

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

Customers review products and reply to reviews; staff can hide reviews. QA reports:

- A fourth review within a minute still goes through.
- The word filter is unreliable: "Total garbage." was accepted right after another review was rejected.
- Average ratings are sometimes a tenth too low (4.35 shows as 4.3).
- Every review comes back without a reply count.
- Reviewing the same product twice crashes the server (500).
- Any logged-in user can hide reviews.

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

`src/routes` → `src/controllers` → `src/services` (moderation, rate limiting, ratings) → `src/models`.
`src/serializers.js` builds the JSON responses.

## Specification

Every endpoint needs a user: send the user's id in the `x-user-id` header (missing or unknown → `401`).
Hiding a review needs a staff user (`isStaff: true`); others get `403`. Errors are `{"error": "<message>"}`.
Unknown or malformed ids → `404`.

### `POST /api/products/:id/reviews`: write a review

Body: `{"rating": 1-5, "body": "text"}`. On success: `201` with the review.

Checks, in this order:

1. `rating` must be a whole number (a JSON number) from 1 to 5, and `body` must be a non-blank string → otherwise `400`.
2. **Rate limit:** a user may post **at most 3 reviews in any 60 seconds** (across all products). The 4th
   one within the minute → `429` with `{"error": "Too many reviews. Try again in a minute."}`. The limit is
   **per user**, and only reviews that were actually saved count.
3. **Language filter:** the body is rejected with `400` if it contains a banned word (`scam`, `fake`,
   `spam`, `garbage`) as a **whole word, ignoring case**. Words that merely contain one, such as
   `scampi` or `fakery`, are fine. The filter must give the same answer every time for the same text.
4. **One review per product per user:** a second review of the same product → `400` with
   `{"error": "You already reviewed this product."}`.

### `GET /api/products/:id/reviews`

Visible (not hidden) reviews, newest first:
`{"id", "author" (username), "rating", "body", "isHidden", "replyCount", "createdAt"}`.
`replyCount` is that review's number of replies.

### `POST /api/reviews/:id/replies`

Body: `{"body": "text"}` (not blank, else `400`). `201` with `{"id", "author", "body"}`. Replying to a hidden
or unknown review → `404`.

### `GET /api/products/:id/summary`

`{"count": n, "average": a}` over **visible** reviews only. `average` is rounded **half up** to one
decimal (2.25 → 2.3, 4.35 → 4.4) and is `null` when there are no visible reviews.

### `POST /api/reviews/:id/hide` (staff only)

`200` with the review. Already hidden → `400`.
