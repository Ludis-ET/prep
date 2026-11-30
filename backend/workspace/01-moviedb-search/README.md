# MovieDB: Repair Search

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

MovieDB customers report that search is broken. Basic search misses movies that clearly
match, ignores the search-type dropdown, and shows some movies twice. Advanced search returns
nothing when a genre is picked, and the range filters behave strangely. Unreleased movies have
also been spotted in results.

Fix the backend so that both endpoints follow the specification below.

## Rules

- Do **not** edit the test assertions in `movies/tests/test_search.py`, and do not edit this README.
- You may change any other file, and add helpers.
- Models are correct. You should not need a migration.

## Run the tests

```bash
python manage.py test movies          # visible tests (6)
python manage.py test movies -v 2     # same, with each test name
python manage.py test movies.tests.test_search.AdvancedSearchTests.test_rating_and_year_ranges_are_inclusive
python manage.py test grader          # hidden grader tests: run these only when you're done
python manage.py test edge            # edge-case suite (read-only, safe to open)
```

## Data model

`Movie`: `title`, `description`, `release_year`, `rating` (0.0 to 10.0), `popularity`,
`is_published`, and many-to-many `genres` (`Genre.name`), `directors`, `writers`, `cast`
(all `Person.name`).

## Specification

These rules apply to **every** endpoint:

1. Only **published** movies are ever returned.
2. Text matching is **case-insensitive** and **partial** (`"dark"` matches `"The Dark Knight"`).
3. Each movie appears **at most once** in a response.
4. Results are sorted by `rating` **descending**, then `popularity` **descending**.
5. The response body is a JSON list of movies (see `MovieSerializer`).

### 1. Basic search: `GET /api/movies/search/?q=<text>&type=<all|title|celebs>`

| `type` | Matches `q` against |
|---|---|
| `all` (default when `type` is omitted) | title, description, cast names, director names |
| `title` | title only |
| `celebs` | cast names and director names |

- `q` missing or blank → `400`.
- Unknown `type` → `400`.

### 2. Advanced search: `GET /api/movies/advanced-search/`

All query parameters are optional. Every filter that is present must hold (filters combine with **AND**).

| Parameter | Meaning |
|---|---|
| `genres` | Comma-separated genre names, for example `Sci-Fi,Comedy`. A movie matches if it has **any** of them. Ignore spaces around names. |
| `min_rating`, `max_rating` | Inclusive rating range. |
| `min_year`, `max_year` | Inclusive release-year range. |
| `director` | Case-insensitive partial match on any director's name. |
| `writer` | Case-insensitive partial match on any writer's name. |

- No filters → all published movies.
- Non-numeric rating or year → `400`.
- A `min_*` greater than its `max_*` → `400`.
