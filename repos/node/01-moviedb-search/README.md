# MovieDB: Repair Search

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

MovieDB customers report that search is broken. Basic search misses movies that clearly match,
ignores the search-type dropdown, and shows some movies twice. Advanced search returns nothing when
two genres are picked, rejects some valid rating ranges, and shows unreleased movies. Results come
back in a strange order.

Fix the backend so that both endpoints follow the specification below.

## Rules

- Do **not** edit anything in `tests/` or this README.
- You may change any other file, and add helpers. The model is correct.

## Run the tests

```bash
npm test               # visible tests (6)
npm run test:edge      # edge-case suite (read-only, safe to open)
npm run test:grader    # hidden grader tests: run these only when you're done
```

The tests start an in-memory MongoDB by themselves; you don't need a database running.

## Project layout

`src/routes` → `src/controllers/movies.js` (reads the query string, shapes the JSON) →
`src/services/search.js` (builds the MongoDB queries) → `src/models/Movie.js`.

## Data model

`Movie`: `title`, `description`, `releaseYear`, `rating` (0.0 to 10.0), `popularity`, `isPublished`,
and lists of names: `genres`, `directors`, `writers`, `cast`.

## Specification

These rules apply to **every** endpoint:

1. Only **published** movies are ever returned.
2. Text matching is **case-insensitive** and **partial** (`"dark"` matches `"The Dark Knight"`), and the
   text is matched **literally**: characters such as `.`, `*` or `(` have no special meaning. Spaces around
   the text are ignored.
3. Each movie appears **at most once** in a response.
4. Results are sorted by `rating` **descending**, then `popularity` **descending**.
5. The response body is a JSON array of movies:
   `{"id", "title", "description", "releaseYear", "rating", "popularity", "genres", "directors", "writers", "cast"}`.

### 1. Basic search: `GET /api/movies/search?q=<text>&type=<all|title|celebs>`

| `type` | Matches `q` against |
|---|---|
| `all` (default when `type` is omitted) | title, description, cast names, director names |
| `title` | title only |
| `celebs` | cast names and director names |

- `q` missing or blank → `400`.
- Unknown `type` (including `TITLE` or an empty `type=`) → `400`.

### 2. Advanced search: `GET /api/movies/advanced-search`

All query parameters are optional. Every filter that is present must hold (filters combine with **AND**).

| Parameter | Meaning |
|---|---|
| `genres` | Comma-separated genre names, for example `Sci-Fi,Comedy`. A movie matches if it has **any** of them. Ignore spaces around names and empty items. |
| `minRating`, `maxRating` | Inclusive rating range (decimals allowed). |
| `minYear`, `maxYear` | Inclusive release-year range (whole numbers only). |
| `director` | Case-insensitive partial match on any director's name. |
| `writer` | Case-insensitive partial match on any writer's name. |

- No filters → all published movies.
- A blank number (`minRating=`) counts as not given.
- Non-numeric rating or year, or a year that isn't a whole number → `400`.
- A `min*` greater than its `max*` → `400` (compare the numbers: `minRating=7.5&maxRating=10` is fine).
