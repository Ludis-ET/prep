# Solutions: spoilers, open only after a timed attempt

Each fix is the smallest change that makes the spec true. "Visible" or "Hidden" says which suite catches it.

---

## 01-moviedb-search (9 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `movies/search.py` `_matches` | `Q(**{field: text})` is an **exact**, case-sensitive match | `Q(**{f"{field}__icontains": text})` | Visible: title search |
| 2 | `movies/views.py` `search` | Reads `search_type` param, but the API uses `type` → type always "all" | `request.query_params.get("type", "all")` | Visible: type respected |
| 3 | `movies/search.py` `basic_search` | M2M joins (cast, directors) return a movie once per matching row | add `.distinct()` before `.order_by(...)` | Visible: each movie once |
| 4 | `movies/search.py` `_apply_range` | low/high swapped (`__lte` low, `__gte` high) | `low → __gte`, `high → __lte` | Visible: ranges |
| 5 | `movies/views.py` `advanced` | `genres` passed as the raw string `"Sci-Fi,Comedy"`; `__in` then iterates its **characters** | `[g.strip() for g in params.get("genres", "").split(",") if g.strip()]` | Visible: genres any |
| 6 | `movies/search.py` `advanced_search` | starts from `Movie.objects.all()` → unpublished movies leak | start from `published_movies()` | Visible: genres/published, sorting |
| 7 | `movies/search.py` `ORDERING` | `"rating"` sorts ascending | `("-rating", "-popularity")` | Visible: sorting |
| 8 | `movies/search.py` `basic_search` | "all" search ignores `description` | add `| _matches("description", query)` | Hidden |
| 9 | `movies/search.py` `advanced_search` | `writer` filter parsed but never applied | `if filters.get("writer"): queryset = queryset.filter(_matches("writers__name", filters["writer"]))` | Hidden |

**Lessons:** `__icontains` vs exact; `.distinct()` after filtering across many-to-many; query-param
names must match the README; `__in` needs a list, not a string; check the base queryset for
"only published" rules.

---

## 02-moviedb-follows (8 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `catalog/services.py` `follow_actor` | builds `Follow(...)` but never saves it | `Follow.objects.create(user=user, actor=actor)` | Visible: follow persists |
| 2 | same | no duplicate check (with #1 fixed you get an `IntegrityError` → 500) | `if Follow.objects.filter(user=user, actor=actor).exists(): raise AlreadyFollowing()` | Visible: follow twice |
| 3 | `catalog/services.py` `unfollow_actor` | deletes **every** user's follow of that actor | `Follow.objects.filter(user=user, actor=actor).delete()` | Visible: unfollow |
| 4 | `catalog/urls.py` | `/publish/` routed to `AdminMovieDetailView` (GET only) → `405` | route it to `PublishMovieView` | Visible: publishing |
| 5 | `catalog/services.py` `create_movie` / `publish_movie` | notifies on **create** (before actors are attached, and before publish); never on publish | remove the call from `create_movie`; call `notify_followers(movie)` in `publish_movie` after saving | Visible: publishing |
| 6 | `catalog/services.py` `unread_count` | counts all notifications | `.filter(user=user, is_read=False)` | Visible: unread count |
| 7 | `catalog/services.py` `mark_read` | `.filter(movie=...).update(is_read=True)` marks **everyone's** notifications for that movie | `notification.is_read = True; notification.save(update_fields=["is_read"])` | Visible: isolation |
| 8 | `catalog/serializers.py` `NotificationSerializer` | `message` field overridden with `source="actor.name"` | delete that line so the model's `message` is used | Hidden |

**Lessons:** a model instance isn't saved until `.save()`/`.create()`; always scope queries by
`request.user`; check `urls.py` when you see `405`; a side effect in the wrong function is a common bug.

---

## 03-workflow-issues (7 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `issues/services.py` `create_issue` | `issue.labels.set(...)` **before** `issue.save()` → `ValueError` (500) on every create | save first, then set labels | Visible: all |
| 2 | `issues/views.py` `post` | returns `serializer.data` of the **input** serializer (no `id`/`identifier`) | `Response(IssueSerializer(issue).data, status=201)` | Visible: all |
| 3 | `issues/services.py` `next_issue_number` | global `Issue.objects.count() + 1` | `(Issue.objects.filter(team=team).aggregate(last=Max("number"))["last"] or 0) + 1` | Visible: per team; Hidden: gaps |
| 4 | `issues/serializers.py` | `title` is `required=False, allow_blank=True` | `serializers.CharField(max_length=200)` (required, trims, rejects blank) | Visible: title |
| 5 | `issues/services.py` `create_issue` | `parent` accepted but never assigned | add `parent=parent` to `Issue(...)` | Visible: sub-issue |
| 6 | `issues/serializers.py` `validate` | parent team not checked | `if parent and parent.team_id != attrs["team"].id: raise serializers.ValidationError({"parent": "..."})` | Visible: same team |
| 7 | `issues/services.py` `log_created` | `Activity(...)` built but never saved | `Activity.objects.create(...)` | Visible: logged |

**Lessons:** fix the crash that blocks every test first; M2M needs a saved instance; "highest +
1" is not "count + 1"; validate cross-field rules in `Serializer.validate()`; return the saved
object through the output serializer.

---

## 04-review-ratings (7 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `reviews/services.py` `check_rate_limit` | `recent > 3` lets the 4th review in a minute through | `if recent >= MAX_REVIEWS_PER_MINUTE:` | Visible: rate limit |
| 2 | `reviews/services.py` `is_clean` | substring test: "scampi" contains "scam" | `re.search(rf"\b{re.escape(w)}\b", text, re.IGNORECASE)` for each word | Visible: whole words |
| 3 | `reviews/services.py` `product_summary` | `round(avg, 1)` is banker's rounding on a float (2.25 → 2.2) | `Decimal(str(avg)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)`, returned as `float` | Visible: average |
| 4 | `reviews/serializers.py` `ReviewSerializer` | `reply_count = IntegerField(read_only=True, default=0)` is always 0 | `SerializerMethodField` returning `review.replies.count()` | Visible: reply count |
| 5 | `reviews/services.py` `create_review` | no duplicate check, so the UniqueConstraint raises `IntegrityError` (500) | after the word filter: `if Review.objects.filter(product=product, author=user).exists(): raise ReviewError("You already reviewed this product.")` | Visible: second review |
| 6 | `reviews/views.py` `HideReviewView` | default permission is `IsAuthenticated`, so anyone can hide | `permission_classes = [IsAdminUser]` | Visible: staff only |
| 7 | `reviews/services.py` `product_summary` | hidden reviews are counted | `.filter(product=product, is_hidden=False)` | Hidden |

**Lessons:** "at most N" is `>=` when you're about to add one; substring vs whole word; never `round()`
money-like or half-up values, use `Decimal`; a read-only serializer field needs a source or a method;
catch a unique constraint before the database does.

---

## 05-cart-checkout (7 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `cart/views.py` `CartView.post` | `int(request.data.get("quantity", 1))`: "two" → 500, 0 accepted | input serializer: `item_id = IntegerField()`, `quantity = IntegerField(min_value=1, default=1)` | Visible: quantity |
| 2 | `cart/services.py` `apply_coupon` | `Coupon.objects.get(code=code)` is case-sensitive | `Coupon.objects.filter(code__iexact=code, is_active=True).first()`, `None` → `CartError("Invalid coupon.")` | Visible: case |
| 3 | `cart/services.py` `calculate_totals` | total subtracts the unrounded discount, then rounds half-even (17.26 instead of 17.25) | round the percent discount half up to cents first, then `total = subtotal - discount` | Visible: rounding |
| 4 | `cart/services.py` `calculate_totals` | discount can exceed the subtotal (negative total) | `discount = min(discount, subtotal)` | Visible: negative total |
| 5 | `cart/services.py` `checkout` | stock never checked; negative stock violates the CHECK constraint (500) | check every line first: `raise CartError(f"Not enough stock for {title}.")` | Visible: stock |
| 6 | `cart/services.py` `apply_coupon` | inactive coupons accepted | `is_active=True` in the lookup (fix #2) | Hidden |
| 7 | `cart/services.py` `checkout` | not all-or-nothing: checking line by line while deducting leaves earlier lines deducted | check all lines before writing, and wrap the writes in `transaction.atomic()` | Hidden |

**Lessons:** validate input with a serializer instead of `int()`; `__iexact` for codes; round each money
value once, then do arithmetic with the rounded values; check everything before you write anything.

---

## 06-package-tracker (6 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `tracker/services.py` `add_checkpoint` | `VALID_TRANSITIONS` is never used | `if status not in VALID_TRANSITIONS[package.current_status]: raise TrackingError(f"Cannot go from {cur} to {new}.")` | Visible: delivered is final |
| 2 | `tracker/services.py` `add_checkpoint` | no ordering check, so a late scan overwrites a newer status | compare with the latest checkpoint's timestamp (equal is fine) | Visible: older scan |
| 3 | `tracker/services.py` `add_checkpoint` | a retried scan hits the UniqueConstraint (500) | check for the same location/status/timestamp first → `"Duplicate scan."` | Visible: duplicate |
| 4 | `tracker/services.py` `add_checkpoint` | `delivered_at` never set | `package.delivered_at = timestamp` (the scan time) and add it to `update_fields` | Visible: delivered_at |
| 5 | `tracker/services.py` `can_view` | always `True` | public → True; private → sender or staff | Visible: private |
| 6 | `tracker/views.py` `CheckpointCreateView` | raw `request.data` strings: timestamp never parsed (TypeError when compared, 500 on "yesterday"), any status stored | `CheckpointInput` serializer with `DateTimeField`, `ChoiceField`, `CharField(max_length=...)` | Hidden |

**Lessons:** a lookup table that nothing reads is a bug; parse timestamps before comparing them and
compare instants, not strings; `update_fields` must list every field you changed.

---

## 07-support-desk (7 bugs)

| # | File | Bug | Fix | Caught by |
|---|---|---|---|---|
| 1 | `tickets/views.py` `TicketListCreateView.post` | validates and echoes the input but never saves | `ticket = serializer.save(author=request.user)`; return `TicketSerializer(ticket).data` | Visible: create |
| 2 | `tickets/urls.py` | `/replies/` routed to `TicketDetailView` (GET only) → 405 | route it to `ReplyCreateView` | Visible: reply |
| 3 | `tickets/views.py` `ReplyCreateView` | `author=ticket.author` | `author=request.user` | Visible: reply |
| 4 | `tickets/views.py` `ReplyCreateView` | closed tickets accept replies | `if ticket.status == Ticket.Status.CLOSED: return 400 {"detail": "Ticket is closed."}` | Visible: closed |
| 5 | `tickets/views.py` `CloseTicketView` | `save(update_fields=["closed_at"])` never writes the status | `update_fields=["status", "closed_at"]` | Visible: close |
| 6 | `tickets/views.py` `TicketListCreateView.get` | customers see every ticket | `visible_tickets(user)`: all for staff, `filter(author=user)` otherwise | Visible: own tickets |
| 7 | `tickets/views.py` detail, reply, close | `get_object_or_404(Ticket, pk=pk)` ignores ownership | `get_object_or_404(visible_tickets(request.user), pk=pk)` → 404 for others | Hidden |

**Lessons:** check `urls.py` first when you see 405; nothing is stored until `.save()`; take the author
from `request.user`, never from the object; scope every queryset, not just the list.
