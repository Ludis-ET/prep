# Package Tracking: Repair Checkpoint Scans

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

Facility scanners post a checkpoint each time a package is scanned, and customers look packages up by
tracking number. Operations reports:

- A delayed `IN_TRANSIT` scan arriving after delivery moved a package from `DELIVERED` back to `IN_TRANSIT`.
- Scans that arrive late (with an older timestamp) overwrite the newer status.
- `deliveredAt` shows when the scan was uploaded, not when the package was delivered.
- When a scanner retries the same scan, the server crashes (500).
- Private packages can be looked up by anyone, but their own senders get `403`.
- A scan sent without a time zone (`"2027-03-01T10:00:00"`) lands hours off.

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

The tests start an in-memory MongoDB by themselves. They also run in a non-UTC time zone on purpose.

## Project layout

`src/routes` → `src/controllers/packages.js` → `src/services/tracking.js` (transition table, timestamp
parsing, visibility, scan rules) → `src/models`.

## Specification

Identify the caller with the `x-user-id` header (a user id). Errors are `{"error": "<message>"}`.

### `GET /api/packages/:trackingNumber`

Unknown tracking number → `404`. Returns the package with its checkpoints, oldest first:

```json
{"id": "6650...", "trackingNumber": "AMZ1001", "recipientName": "Bob", "currentStatus": "IN_TRANSIT",
 "isPrivate": false, "createdAt": "...", "deliveredAt": null,
 "checkpoints": [{"id": "...", "location": "Seattle FC", "status": "PICKED_UP", "timestamp": "2027-01-10T10:00:00.000Z", "details": ""}]}
```

Public packages can be read by anyone, including callers without the header. A **private** package can
be read only by its **sender** or a **staff** user (`isStaff: true`); anyone else, including callers without
the header, gets `403`.

### `POST /api/packages/:trackingNumber/checkpoints` (staff only)

Body: `{"location": "Seattle FC", "status": "PICKED_UP", "timestamp": "2027-01-10T10:00:00Z", "details": ""}`.
No header or unknown user → `401`; a non-staff user → `403`; unknown tracking number → `404`.
On success: `201` with the package (same shape as GET).

Checks, in this order. Each failure is a `400` and stores nothing:

1. **Input.** `location` is required and not blank. `status` must be exactly one of `CREATED`, `PICKED_UP`,
   `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `EXCEPTION`. `timestamp` is optional (default: now) and must
   be an ISO 8601 date-time string; one **without** an offset (no `Z`, no `+02:00`) is read as **UTC**, whatever
   time zone the server runs in. `details` is optional (up to 255 characters).
2. **Duplicate scan.** A checkpoint with the same location, status and timestamp already exists for this
   package → `{"error": "Duplicate scan."}`.
3. **Out of order.** The timestamp is earlier than the package's latest checkpoint →
   `{"error": "Scan is older than the latest checkpoint."}`. An equal timestamp is fine. Compare instants,
   not strings: `12:00+02:00` is the same moment as `10:00Z`.
4. **Transition.** The move from the current status must be in this table → otherwise
   `{"error": "Cannot go from <CURRENT> to <NEW>."}`

| Current            | Allowed next                                  |
|--------------------|-----------------------------------------------|
| `CREATED`          | `PICKED_UP`, `EXCEPTION`                      |
| `PICKED_UP`        | `IN_TRANSIT`, `EXCEPTION`                     |
| `IN_TRANSIT`       | `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `EXCEPTION` |
| `OUT_FOR_DELIVERY` | `DELIVERED`, `EXCEPTION`                      |
| `EXCEPTION`        | `IN_TRANSIT`, `OUT_FOR_DELIVERY`              |
| `DELIVERED`        | nothing (final)                               |

When the scan is accepted, `currentStatus` becomes its status. A `DELIVERED` scan sets `deliveredAt` to
**the scan's timestamp** (not the time the request arrived).
