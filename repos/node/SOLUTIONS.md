# Solutions (Node.js repos): spoilers, open only after a timed attempt

Each fix is the smallest change that makes the spec true. "Caught by" names the test that fails until it's fixed;
`hidden:` means only the grader catches it, `edge:` the edge-case suite. Generated from tools/drills_node.py.

---

## 01-moviedb-search: MovieDB: Repair Search (9 bugs)

### 1. Case-sensitive, and the text is read as a regex

`src/services/search.js` · caught by: title search is a case-insensitive partial match

new RegExp(text) has no i flag, so "dark" misses "The Dark Knight". The text is also regex syntax: "(" throws and ".*" matches everything. escapeRegex() already exists in src/utils.

```js
const escapeRegex = require("../utils/escapeRegex");

return new RegExp(escapeRegex(String(text).trim()), "i");
```

### 2. The switch falls through

`src/services/search.js` · caught by: the search type is respected

case "title" has no break, so execution runs on into case "celebs" and a title search becomes a cast/director search.

```js
case "title":
  fields = ["title"];
  break;
// or use a lookup object: const FIELDS = { title: [...], celebs: [...], all: [...] }
```

### 3. One query per field returns movies twice

`src/services/search.js` · caught by: an 'all' search returns each movie once

Each field is queried separately and the results are concatenated, so a movie matching the title and the cast appears twice. MongoDB can do it in one query.

```js
const movies = await Movie.find({ isPublished: true, $or: fields.map(field => ({ [field]: pattern })) });
```

### 4. Numbers are checked, then compared as strings

`src/services/search.js` · caught by: rating and year ranges are inclusive

readNumber() returns the original string, so min > max compares text: "7.5" > "10" is true and a valid range is rejected. (Mongoose converts the query values itself, which hides the problem in the query.) Years must also be whole numbers.

```js
const number = Number(value);
if (Number.isNaN(number) || (integer && !Number.isInteger(number))) throw new HttpError(400, ...);
return number;
```

### 5. $all instead of $in

`src/services/search.js` · caught by: genres match any, and only published movies are returned

$all matches movies that have every listed genre. The spec says any of them.

```js
filter.genres = { $in: names };
```

### 6. Advanced search shows unpublished movies

`src/services/search.js` · caught by: genres match any, and only published movies are returned

Basic search filters on isPublished, advanced search doesn't.

```js
const filter = { isPublished: true };
```

### 7. The sort comparator returns a boolean

`src/services/search.js` · caught by: results are sorted by rating, then popularity

Array.sort expects a negative, zero or positive number. a.rating < b.rating gives true or false (1 or 0), never "a first", so the order is wrong. Popularity must also break ties.

```js
return b.rating - a.rating || b.popularity - a.popularity;
```

### 8. 'all' search skips the description

`src/services/search.js` · caught by: hidden: an 'all' search includes the description

The README says all matches title, description, cast and directors. No visible test checks the description; the hidden grader does.

```js
fields = ["title", "description", "cast", "directors"];
```

### 9. The writer filter is never applied

`src/services/search.js` · caught by: hidden: the writer filter

The README lists writer, but advancedSearch() only handles director.

```js
if (query.writer) filter.writers = contains(query.writer);
```

---

## 02-moviedb-follows: MovieDB: Repair Follows and Notifications (10 bugs)

### 1. The follow is never saved

`src/controllers/follows.js` · caught by: a follow is saved

updateOne() only changes documents that already exist. Without { upsert: true } nothing is inserted, yet the handler answers 201.

```js
if (await Follow.exists({ user: req.user._id, actor: actor._id })) throw new HttpError(400, "You already follow this actor.");
await Follow.create({ user: req.user._id, actor: actor._id });
```

### 2. Following twice isn't rejected

`src/controllers/follows.js` · caught by: you can't follow the same actor twice

Adding { upsert: true } alone saves the follow but still answers 201 the second time. The spec wants 400 (and the unique index would throw E11000 on a plain create).

```js
if (await Follow.exists({ user: req.user._id, actor: actor._id })) throw new HttpError(400, "You already follow this actor.");
```

### 3. Unfollow deletes everyone's follow

`src/controllers/follows.js` · caught by: unfollowing removes only your own follow

The filter has no user, so every user's follow of that actor is deleted.

```js
await Follow.deleteOne({ user: req.user._id, actor: actor._id });
```

### 4. One notification per user, not per followed actor

`src/services/notify.js` · caught by: publishing notifies followers once per followed actor

The Set skips a user's second follow, but the spec wants one notification per followed actor in the movie.

```js
for (const follow of follows) {
  await Notification.create({ ... });
}
```

### 5. /:id swallows /unread-count

`src/routes/index.js` · caught by: the unread count drops after reading

Express tries routes in order. /me/notifications/:id is declared first, so "unread-count" is taken as an id and the request ends in a 404.

```js
router.get("/me/notifications/unread-count", requireUser, notifications.unreadCount);
router.get("/me/notifications/:id", requireUser, notifications.show);
```

### 6. A query's .length is undefined

`src/controllers/notifications.js` · caught by: the unread count drops after reading

Notification.find() returns a Query, not an array; it has no length and it was never awaited. JSON drops undefined, so the response is {}.

```js
res.json({ unreadCount: await countUnread(req.user._id) });
```

### 7. Mark-read returns the old document and ignores the owner

`src/controllers/notifications.js` · caught by: reading a notification marks only that one

findByIdAndUpdate() returns the document as it was before the update unless you pass { new: true }, and the id alone lets anyone mark anyone's notification.

```js
const n = await findOwn(req);
n.isRead = true;
await n.save();
```

### 8. The actor isn't populated in the message

`src/services/notify.js` · caught by: hidden: the notification message text

follow.actor is an ObjectId until you populate it, so follow.actor.name is undefined: "undefined has a new movie".

```js
const follows = await Follow.find({ actor: { $in: movie.actors } }).populate("actor");
```

### 9. Any user can publish

`src/routes/index.js` · caught by: hidden: non-admins can't create or publish

Creating needs requireStaff, but publishing only checks that someone is logged in.

```js
router.post("/admin/movies/:id/publish", requireStaff, admin.publish);
```

### 10. Following list isn't sorted by name

`src/controllers/follows.js` · caught by: edge: the following list is sorted by name and private

The README says sorted by name; the follows come back in insertion order.

```js
const actors = follows.map(f => f.actor).sort((a, b) => a.name.localeCompare(b.name));
```

---

## 03-workflow-issues: Workflow: Repair Issue and Sub-Issue Creation (8 bugs)

### 1. The raw document is returned

`src/controllers/issues.js` · caught by: creating an issue returns the saved issue

The Mongoose document has no identifier and its team is an ObjectId. present() builds the documented shape and the GET routes already use it.

```js
res.status(201).json(await present(issue));
```

### 2. Numbering picks the lowest number

`src/services/issues.js` · caught by: numbers count up separately per team

sort("number") is ascending, so findOne() returns issue 1 every time: the third issue gets number 2 again and the unique index throws E11000 (500).

```js
const last = await Issue.findOne({ team: team._id }).sort({ number: -1 });
```

### 3. A title of spaces passes

`src/services/issues.js` · caught by: a title is required and can't be blank

"   " is truthy, and it's saved untrimmed. Check the trimmed value and save it trimmed.

```js
if (typeof title !== "string" || !title.trim()) throw invalid("title", "Title is required.");
// and save title.trim()
```

### 4. ObjectIds compared with !==

`src/services/issues.js` · caught by: a sub-issue is linked to its parent

Two ObjectId objects are never === even when they hold the same id, so every parent is "from another team". Use .equals().

```js
if (!parent.team.equals(team._id)) throw invalid("parent", "Parent must belong to the same team.");
```

### 5. The parent is never set

`src/services/issues.js` · caught by: a sub-issue is linked to its parent

parent is pulled out of the body by the destructuring and checked, but never passed to new Issue().

```js
new Issue({ ..., parent: parent ? parent._id : null })
```

### 6. The whole user document in the message

`src/services/issues.js` · caught by: creation is logged

A Mongoose document in a template string prints as { _id: new ObjectId(...), username: ... }.

```js
message: `${user.username} created ${team.key}-${issue.number}`
```

### 7. Labels are checked after the issue is saved

`src/services/issues.js` · caught by: hidden: an unknown parent or label creates nothing

An unknown label returns 400, but the issue (and its number) is already saved. Validate everything first, then save once.

```js
// check labels before new Issue(...); pass labels: labels.map(l => l._id); one save()
```

### 8. Filtering by team key fails

`src/controllers/issues.js` · caught by: hidden: the list can filter by team

?team=ENG is a key, but issue.team stores the team's ObjectId, so Mongoose can't cast "ENG" (400).

```js
const team = await Team.findOne({ key: req.query.team });
if (!team) return res.json([]);
filter.team = team._id;
```

---

## 04-review-ratings: Reviews and Ratings: Repair Submission and Moderation (9 bugs)

### 1. The limiter lets a 4th review through

`src/services/rateLimiter.js` · caught by: a 4th review within a minute is rate limited

With 3 reviews in the window, 3 > 3 is false. "At most 3" means block when there are already 3.

```js
return recent(key, now).length >= MAX_PER_WINDOW;
```

### 2. A global regex remembers where it stopped

`src/services/moderation.js` · caught by: the word filter matches whole words only, every time

A regex with the g flag keeps lastIndex between .test() calls. After one match, the next call starts mid-string and misses a banned word. Drop the g flag.

```js
const BANNED_PATTERN = new RegExp(`\\b(${BANNED.join("|")})\\b`, "i");
```

### 3. toFixed() rounds 4.35 down

`src/services/ratings.js` · caught by: the average rounds half up

4.35 is stored as 4.3499999…, so toFixed(1) gives "4.3". Round from the integer total instead.

```js
{ $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$rating" } } }
...
average: Math.round((row.total * 10) / row.count) / 10
```

### 4. replyCount is never populated

`src/controllers/reviews.js` · caught by: replyCount is per review

replyCount is a Mongoose virtual with count: true. It's undefined until you populate it, and JSON drops undefined.

```js
.populate(["author", "replyCount"])
```

### 5. A second review crashes with E11000

`src/controllers/reviews.js` · caught by: a second review of the same product is rejected

The unique index on (product, author) throws a duplicate-key error, which ends as a 500. Check first; the README puts this after the word filter.

```js
if (await Review.exists({ product: product._id, author: req.user._id })) {
  throw new HttpError(400, "You already reviewed this product.");
}
```

### 6. Any user can hide reviews

`src/routes/index.js` · caught by: only staff can hide reviews

Hiding is for staff only.

```js
router.post("/reviews/:id/hide", requireStaff, reviews.hide);
```

### 7. The limit is per IP, not per user

`src/controllers/reviews.js` · caught by: hidden: the rate limit is per user

Everyone behind the same address shares one limit. The README says per user.

```js
const key = String(req.user._id);
```

### 8. The summary counts hidden reviews

`src/services/ratings.js` · caught by: hidden: hidden reviews are left out of the summary

The summary is over visible reviews only.

```js
{ $match: { product: productId, isHidden: false } }
```

### 9. A rating of 4.5 is accepted

`src/controllers/reviews.js` · caught by: hidden: invalid input is rejected

The check never asks for a whole number (and "five" only fails later, by luck).

```js
if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, ...);
```

---

## 05-cart-checkout: Cart & Checkout: Repair Discounts and Stock Checks (9 bugs)

### 1. parseInt(...) || 1 accepts anything

`src/controllers/cart.js` · caught by: quantity must be a positive whole number

parseInt("two") is NaN and 0 is falsy, so both become 1; parseInt(2.5) is 2. Validate instead of defaulting.

```js
function parseQuantity(raw) {
  if (raw === undefined) return 1;
  const value = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw;
  return Number.isInteger(value) && value >= 1 ? value : null;
}
```

### 2. Coupon lookup is case-sensitive

`src/services/cart.js` · caught by: coupon codes ignore case and spaces

Codes are stored in upper case; "save10" doesn't match "SAVE10".

```js
const coupon = code ? await Coupon.findOne({ code: code.toUpperCase(), isActive: true }) : null;
```

### 3. Percent discounts leave half a cent

`src/services/cart.js` · caught by: a percent discount is rounded half up to the cent and adds up

15% of 2030 cents is 304.5 cents, and (3.045).toFixed(2) prints "3.04". Round to a whole cent first.

```js
Math.round((subtotal * coupon.percent) / 100)
```

### 4. The discount can exceed the subtotal

`src/services/cart.js` · caught by: a discount can't make the total negative

A $100 voucher on a $15 cart gives a negative total.

```js
discount = Math.min(discount, subtotal);
```

### 5. Checkout never checks stock

`src/services/cart.js` · caught by: checking out more than the stock is rejected

MongoDB happily stores negative stock; nothing stops $inc.

```js
for (const line of cart.items) {
  if (line.quantity > line.item.stock) throw new HttpError(400, `Not enough stock for ${line.item.title}.`);
}
```

### 6. The emptied cart is never saved

`src/services/cart.js` · caught by: a successful checkout updates stock and empties the cart

Changing the document in memory doesn't write it. Without await cart.save() the items and coupon stay.

```js
cart.items = [];
cart.coupon = null;
await cart.save();
```

### 7. Inactive coupons are accepted

`src/services/cart.js` · caught by: hidden: an inactive coupon is rejected

The lookup never checks isActive.

```js
Coupon.findOne({ code: code.toUpperCase(), isActive: true })
```

### 8. Checkout isn't all or nothing

`src/services/cart.js` · caught by: hidden: a failed checkout changes nothing

If you check each line while deducting, earlier lines are already deducted when a later one fails. Check every line before changing anything.

```js
// 1. check all lines  2. deduct  3. create the order  4. clear and save the cart
```

### 9. A missing itemId is a 404, not a 400

`src/controllers/cart.js` · caught by: edge: bad item ids

The README separates a missing itemId (400) from an unknown or malformed one (404).

```js
if (req.body.itemId === undefined || req.body.itemId === null || req.body.itemId === "") throw new HttpError(400, "itemId is required.");
```

---

## 06-package-tracker: Package Tracking: Repair Checkpoint Scans (7 bugs)

### 1. The transition table is never used

`src/services/tracking.js` · caught by: a delivered package can't go back in transit

TRANSITIONS is defined but addCheckpoint() accepts any next status, so a late IN_TRANSIT scan reopens a delivered package.

```js
if (!TRANSITIONS[pkg.currentStatus].includes(status)) {
  throw new HttpError(400, `Cannot go from ${pkg.currentStatus} to ${status}.`);
}
```

### 2. Late scans overwrite newer ones

`src/services/tracking.js` · caught by: a scan older than the latest one is rejected

Nothing compares the scan with the latest checkpoint. Compare Date objects (instants), not ISO strings; equal is fine.

```js
const latest = await Checkpoint.findOne({ package: pkg._id }).sort({ timestamp: -1, _id: -1 });
if (latest && at < latest.timestamp) throw new HttpError(400, "Scan is older than the latest checkpoint.");
```

### 3. A retried scan crashes with E11000

`src/services/tracking.js` · caught by: a retried scan is rejected as a duplicate

The unique index on (package, location, status, timestamp) throws, ending in a 500. Check first; the README puts it before the order and transition checks.

```js
if (await Checkpoint.exists({ package: pkg._id, location: location.trim(), status, timestamp: at })) throw new HttpError(400, "Duplicate scan.");
```

### 4. deliveredAt is the upload time

`src/services/tracking.js` · caught by: deliveredAt is the scan time

It must be the scan's timestamp.

```js
if (status === "DELIVERED") pkg.deliveredAt = at;
```

### 5. Anonymous callers can read private packages

`src/services/tracking.js` · caught by: a private package is only visible to its sender

No user means no access to a private package.

```js
if (!pkg.isPrivate) return true;
if (!user) return false;
```

### 6. The sender is compared with ===

`src/services/tracking.js` · caught by: a private package is only visible to its sender

Two ObjectId objects are never ===, so the sender is locked out. Use .equals().

```js
return user.isStaff || pkg.sender.equals(user._id);
```

### 7. A time without an offset is read as local time

`src/services/tracking.js` · caught by: edge: a timestamp without an offset is UTC

new Date("2027-03-01T10:00:00") uses the server's time zone; the README says UTC. Add "Z" when there's no offset. (The tests run in a non-UTC zone on purpose.)

```js
const date = new Date(/(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`);
```

---

## 07-support-desk: Support Desk: Repair Tickets and Replies (7 bugs)

### 1. New tickets are never saved

`src/controllers/tickets.js` · caught by: a created ticket is saved

new Ticket() plus validate() checks the data but writes nothing. Mongoose gives the object an _id straight away, so the response looks saved.

```js
const ticket = await Ticket.create({ title, description, priority, author: req.user._id });
await ticket.populate("author");
```

### 2. Replies are routed as GET

`src/routes/index.js` · caught by: an agent's reply is saved with the agent as its author

The route is registered with router.get, so POST falls through to the 404 handler ("Cannot POST").

```js
router.post("/tickets/:id/replies", tickets.addReply);
```

### 3. The reply's author is the ticket's author

`src/controllers/tickets.js` · caught by: an agent's reply is saved with the agent as its author

The reply is credited to the customer who opened the ticket instead of the person replying.

```js
Reply.create({ ticket: ticket._id, author: req.user._id, body: req.body.body })
```

### 4. Closed tickets accept replies

`src/controllers/tickets.js` · caught by: a closed ticket takes no replies

Nothing checks the status first.

```js
if (ticket.status === "closed") throw new HttpError(400, "Ticket is closed.");
```

### 5. Closing doesn't save the status

`src/controllers/tickets.js` · caught by: closing a ticket is saved

The in-memory ticket says closed, but updateOne() writes only closedAt, so the database row stays open.

```js
await ticket.save();
```

### 6. Customers see everyone's tickets

`src/controllers/tickets.js` · caught by: customers only see their own tickets

The list never filters by the requesting user. Agents see all; customers their own.

```js
const filter = req.user.isStaff ? {} : { author: req.user._id };
```

### 7. Detail, reply and close ignore the owner

`src/controllers/tickets.js` · caught by: hidden: another customer's ticket does not exist for you

Another customer can open, reply to or close your ticket by id. Make it a 404, and compare ObjectIds with .equals(), not !==.

```js
if (!req.user.isStaff && !ticket.author.equals(req.user._id)) throw new HttpError(404, "Ticket not found.");
```
