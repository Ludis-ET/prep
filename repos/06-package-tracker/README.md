# Package Tracking: Repair Checkpoint Scans

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

Facility scanners post a checkpoint each time a package is scanned, and customers look packages up
by tracking number. Operations reports:

- A delayed `IN_TRANSIT` scan arriving after delivery moved a package from `DELIVERED` back to `IN_TRANSIT`.
- Scans that arrive late (with an older timestamp) overwrite the newer status.
- Delivered packages show no `delivered_at`.
- When a scanner retries the same scan, the server crashes.
- Private packages can be looked up by anyone who knows the tracking number.
- Scans with a made-up status such as `LOST`, or an unreadable timestamp, are stored or crash the server.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit the test assertions in `tracker/tests/test_tracker.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test tracker          # visible tests (6)
python manage.py test tracker -v 2
python manage.py test edge             # edge-case suite (read-only, safe to open)
python manage.py test grader           # hidden grader tests: run these only when you're done
```

## Specification

### `GET /api/packages/<tracking_number>/`

Unknown tracking number → `404`. Returns the package with its checkpoints, oldest first:

```json
{"id": 1, "tracking_number": "AMZ1001", "recipient_name": "Bob", "current_status": "IN_TRANSIT",
 "is_private": false, "created_at": "...", "delivered_at": null,
 "checkpoints": [{"id": 1, "location": "Seattle FC", "status": "PICKED_UP", "timestamp": "2027-01-10T10:00:00Z", "details": ""}]}
```

Public packages can be read by anyone, including anonymous users. A **private** package can be read
only by its **sender** or a **staff** user; anyone else, including anonymous users, gets `403`.

### `POST /api/packages/<tracking_number>/checkpoints/` (staff only)

Body: `{"location": "Seattle FC", "status": "PICKED_UP", "timestamp": "2027-01-10T10:00:00Z", "details": ""}`.
Non-staff users get `403`; unknown tracking number → `404`. On success: `201` with the package (same shape as GET).

Checks, in this order. Each failure is a `400` and stores nothing:

1. **Input.** `location` is required and not blank. `status` must be exactly one of `CREATED`, `PICKED_UP`,
   `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `EXCEPTION`. `timestamp` is optional (default: now) and must
   be an ISO 8601 date-time; one without an offset is read as UTC. `details` is optional (up to 255 characters).
2. **Duplicate scan.** A checkpoint with the same location, status and timestamp already exists for this
   package → `{"detail": "Duplicate scan."}`.
3. **Out of order.** The timestamp is earlier than the package's latest checkpoint →
   `{"detail": "Scan is older than the latest checkpoint."}`. An equal timestamp is fine. Compare instants,
   not strings: `12:00+02:00` is the same moment as `10:00Z`.
4. **Transition.** The move from the current status must be in this table →
   otherwise `{"detail": "Cannot go from <CURRENT> to <NEW>."}`

| Current            | Allowed next                                 |
|--------------------|----------------------------------------------|
| `CREATED`          | `PICKED_UP`, `EXCEPTION`                     |
| `PICKED_UP`        | `IN_TRANSIT`, `EXCEPTION`                    |
| `IN_TRANSIT`       | `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `EXCEPTION`|
| `OUT_FOR_DELIVERY` | `DELIVERED`, `EXCEPTION`                     |
| `EXCEPTION`        | `IN_TRANSIT`, `OUT_FOR_DELIVERY`             |
| `DELIVERED`        | nothing (final)                              |

When the scan is accepted, `current_status` becomes its status. A `DELIVERED` scan sets `delivered_at` to
**the scan's timestamp** (not the time the request arrived).
