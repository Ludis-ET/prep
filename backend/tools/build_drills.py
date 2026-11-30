"""Regenerate the frontend/src/data/drills.json entries for repos 04-07 (and the source tags for all).

Line numbers are found from anchor text in the starter files, and testOutput is a real run of
the starter's visible tests in a temp copy (workspace/ is never touched).

    backend/.venv/bin/python backend/tools/build_drills.py
"""
import json
import re
import shutil
import subprocess
import sys
import os
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from drills_node import NODE, SOURCE as NODE_SOURCE  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
REPOS = ROOT / "repos"
PROJECT_ROOT = ROOT.parent
OUT = PROJECT_ROOT / "frontend/src/data/drills.json"

SOURCE = {
    "moviedb-search": {"kind": "2027", "label": "2027 cycle"},
    "moviedb-follows": {"kind": "2027", "label": "2027 cycle"},
    "workflow-issues": {"kind": "2027", "label": "2027 cycle"},
    "review-ratings": {"kind": "listed", "label": "Reported title"},
    "cart-checkout": {"kind": "practice", "label": "Practice"},
    "package-tracker": {"kind": "practice", "label": "Practice"},
    "support-desk": {"kind": "2027", "label": "2027 cycle"},
    **NODE_SOURCE,
}

NEW = [
    {
        "id": "review-ratings",
        "title": "Reviews and Ratings: Repair Submission and Moderation",
        "basis": "A Django task called 'Repair MovieDB Reviews and Ratings' (60 min, 6 tests) is listed in FastPrep's catalog of reported Amazon repo tasks: at most 3 reviews a minute per user, a case-insensitive whole-word filter for inappropriate words, and averages rounded to one decimal. No date or role is given. Those three rules are kept; the product setting and the other rules are ours.",
        "dir": "04-review-ratings", "app": "reviews",
        "files": ["README.md", "reviews/services.py", "reviews/views.py", "reviews/serializers.py", "reviews/urls.py", "reviews/models.py", "reviews/tests/test_reviews.py", "config/settings.py"],
        "bugs": [
            {"file": "reviews/services.py", "anchor": "if recent > MAX_REVIEWS_PER_MINUTE:", "title": "Rate limit lets a 4th review through",
             "why": "With 3 reviews in the last minute, recent is 3 and 3 > 3 is False. 'At most 3' means the check is >=.",
             "fix": "if recent >= MAX_REVIEWS_PER_MINUTE:", "test": "test_fourth_review_within_a_minute_is_rate_limited"},
            {"file": "reviews/services.py", "anchor": "return not any(word in lowered for word in BANNED)", "title": "Word filter matches inside other words",
             "why": "`word in lowered` is a substring test, so 'scampi' contains 'scam'. The README wants whole words, ignoring case.",
             "fix": "import re\n\nreturn not any(re.search(rf\"\\b{re.escape(w)}\\b\", text, re.IGNORECASE) for w in BANNED)", "test": "test_language_filter_matches_whole_words_only"},
            {"file": "reviews/services.py", "anchor": "return {\"count\": count, \"average\": round(average, 1)}", "title": "Average uses banker's rounding on a float",
             "why": "round(2.25, 1) is 2.2: Python rounds halves to even, and 2.25 isn't exact in binary anyway. The README says half up.",
             "fix": "from decimal import ROUND_HALF_UP, Decimal\n\nrounded = Decimal(str(average)).quantize(Decimal(\"0.1\"), rounding=ROUND_HALF_UP)\nreturn {\"count\": count, \"average\": float(rounded)}", "test": "test_average_rounds_half_up"},
            {"file": "reviews/serializers.py", "anchor": "reply_count = serializers.IntegerField(read_only=True, default=0)", "title": "reply_count is always 0",
             "why": "A read-only IntegerField with no source falls back to its default. Nothing ever counts the replies.",
             "fix": "reply_count = serializers.SerializerMethodField()\n\ndef get_reply_count(self, review):\n    return review.replies.count()", "test": "test_reply_count_is_per_review"},
            {"file": "reviews/services.py", "anchor": "return Review.objects.create(product=product, author=user, rating=rating, body=body)", "title": "Second review of a product crashes (500)",
             "why": "The model's UniqueConstraint(product, author) raises IntegrityError. Check first and raise ReviewError so the view answers 400. Put it after the language filter, the order the README gives.",
             "fix": "if Review.objects.filter(product=product, author=user).exists():\n    raise ReviewError(\"You already reviewed this product.\")", "test": "test_second_review_of_same_product_is_rejected"},
            {"file": "reviews/views.py", "anchor": "class HideReviewView(APIView):", "title": "Any logged-in user can hide reviews",
             "why": "The project default permission is IsAuthenticated. Hiding is staff only.",
             "fix": "from rest_framework.permissions import IsAdminUser\n\nclass HideReviewView(APIView):\n    permission_classes = [IsAdminUser]", "test": "test_only_staff_can_hide_reviews"},
            {"file": "reviews/services.py", "anchor": "reviews = Review.objects.filter(product=product)", "title": "Summary counts hidden reviews",
             "why": "The README says the summary is over visible reviews only. No visible test hides a review first; the hidden grader does.",
             "fix": "reviews = Review.objects.filter(product=product, is_hidden=False)", "test": "hidden: test_hidden_reviews_are_left_out_of_the_summary"},
        ],
        "prompts": [
            "Walk me through POST /api/products/<id>/reviews/ from urls.py to services.create_review(). In what order are the checks applied? Don't change any code yet.",
            "Is `word in text.lower()` a whole-word match? How do I match whole words only, ignoring case, in Python?",
            "Why does round(2.25, 1) give 2.2 in Python, and how do I round half up with Decimal?",
            "My serializer has `reply_count = serializers.IntegerField(read_only=True, default=0)`. Where would its value come from?",
        ],
    },
    {
        "id": "cart-checkout",
        "title": "Cart & Checkout: Repair Discounts and Stock Checks",
        "basis": "Practice repo, not tied to a specific report. It drills bug types candidates describe in the repo task (wrong lookups, missing validation, rounding, partial writes) in a shopping-cart backend.",
        "dir": "05-cart-checkout", "app": "cart",
        "files": ["README.md", "cart/services.py", "cart/views.py", "cart/serializers.py", "cart/urls.py", "cart/models.py", "cart/tests/test_cart.py", "config/settings.py"],
        "bugs": [
            {"file": "cart/views.py", "anchor": "quantity = int(request.data.get(\"quantity\", 1))", "title": "Quantity isn't validated",
             "why": "int(\"two\") raises ValueError (500), and 0 is accepted as a cart line. A serializer field does all of it: IntegerField(min_value=1, default=1) accepts \"2\" and rejects 0, -1 and 2.5.",
             "fix": "class AddToCartInput(serializers.Serializer):\n    item_id = serializers.IntegerField()\n    quantity = serializers.IntegerField(min_value=1, default=1)\n\n# in post():\ndata = AddToCartInput(data=request.data)\ndata.is_valid(raise_exception=True)\nline = services.add_to_cart(cart, data.validated_data[\"item_id\"], data.validated_data[\"quantity\"])", "test": "test_quantity_must_be_a_positive_integer"},
            {"file": "cart/services.py", "anchor": "coupon = Coupon.objects.get(code=code)", "title": "Coupon lookup is case-sensitive",
             "why": "code=... is an exact match, so 'save10' misses 'SAVE10'.",
             "fix": "coupon = Coupon.objects.filter(code__iexact=code, is_active=True).first()\nif coupon is None:\n    raise CartError(\"Invalid coupon.\")", "test": "test_coupon_code_ignores_case_and_spaces"},
            {"file": "cart/services.py", "anchor": "total = subtotal - discount", "title": "Total uses the unrounded discount",
             "why": "15% of 20.30 is 3.045. The discount is shown rounded half up (3.05), but the total subtracts 3.045 and then rounds half to even, giving 17.26. Round the discount first, then subtract it.",
             "fix": "discount = (subtotal * coupon.discount_value / 100).quantize(CENT, rounding=ROUND_HALF_UP)\n...\ntotal = subtotal - discount", "test": "test_percent_discount_is_rounded_half_up_and_adds_up"},
            {"file": "cart/services.py", "anchor": "discount = coupon.discount_value", "title": "Discount can exceed the subtotal",
             "why": "A $100 voucher on a $15 cart gives a negative total.",
             "fix": "discount = min(discount, subtotal)", "test": "test_discount_cannot_make_total_negative"},
            {"file": "cart/services.py", "anchor": "line.item.stock -= line.quantity", "title": "Checkout never checks stock",
             "why": "Stock goes below zero, the PositiveIntegerField's CHECK constraint raises IntegrityError, and the request fails with 500.",
             "fix": "for line in lines:\n    if line.quantity > line.item.stock:\n        raise CartError(f\"Not enough stock for {line.item.title}.\")", "test": "test_checkout_with_too_little_stock_is_rejected"},
            {"file": "cart/services.py", "anchor": "coupon = Coupon.objects.get(code=code)", "title": "Inactive coupons are accepted",
             "why": "The lookup never looks at is_active. Only the hidden grader tries a deactivated coupon.",
             "fix": "Coupon.objects.filter(code__iexact=code, is_active=True).first()", "test": "hidden: test_inactive_coupon_is_rejected"},
            {"file": "cart/services.py", "anchor": "def checkout(user):", "title": "Checkout is not all or nothing",
             "why": "If you check stock line by line while deducting, earlier lines are already saved when a later one fails. Check every line before changing anything, and wrap the writes in transaction.atomic().",
             "fix": "from django.db import transaction\n\ndef checkout(user):\n    with transaction.atomic():\n        ...  # check all lines first, then deduct, create the order, clear the cart", "test": "hidden: test_failed_checkout_changes_nothing"},
        ],
        "prompts": [
            "Trace POST /api/cart/checkout/ through views.py and services.checkout(). What is written to the database, and in what order?",
            "How do I look up a Django object by a code ignoring case, and only if it is active?",
            "With Decimal, what's the difference between quantize(Decimal('0.01')) and quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)? Give a value where they differ.",
            "How do I make several database writes all or nothing in Django?",
        ],
    },
    {
        "id": "package-tracker",
        "title": "Package Tracking: Repair Checkpoint Scans",
        "basis": "Practice repo, not tied to a specific report. It drills a status state machine, timestamp ordering, duplicate requests and private-data access, all common hidden-test targets.",
        "dir": "06-package-tracker", "app": "tracker",
        "files": ["README.md", "tracker/services.py", "tracker/views.py", "tracker/serializers.py", "tracker/urls.py", "tracker/models.py", "tracker/tests/test_tracker.py", "config/settings.py"],
        "bugs": [
            {"file": "tracker/services.py", "anchor": "VALID_TRANSITIONS = {", "title": "The transition table is never used",
             "why": "VALID_TRANSITIONS is defined, but add_checkpoint() accepts any status, so a late IN_TRANSIT scan reopens a delivered package.",
             "fix": "if status not in VALID_TRANSITIONS[package.current_status]:\n    raise TrackingError(f\"Cannot go from {package.current_status} to {status}.\")", "test": "test_delivered_package_cannot_go_back_in_transit"},
            {"file": "tracker/services.py", "anchor": "checkpoint = Checkpoint.objects.create(", "title": "Late scans overwrite the newer status",
             "why": "Nothing compares the new timestamp with the latest checkpoint. Equal timestamps are allowed.",
             "fix": "latest = package.checkpoints.order_by(\"-timestamp\", \"-id\").first()\nif latest and timestamp < latest.timestamp:\n    raise TrackingError(\"Scan is older than the latest checkpoint.\")", "test": "test_scan_older_than_the_latest_is_rejected"},
            {"file": "tracker/views.py", "anchor": "timestamp=request.data.get(\"timestamp\"),", "title": "Input is never validated or parsed",
             "why": "The timestamp reaches the service as a string: comparing it with a datetime raises TypeError, and 'yesterday' crashes on save. Validate with a serializer: DateTimeField parses offsets (and treats a naive time as UTC here), ChoiceField rejects LOST.",
             "fix": "class CheckpointInput(serializers.Serializer):\n    location = serializers.CharField(max_length=120)\n    status = serializers.ChoiceField(choices=Package.Status.choices)\n    timestamp = serializers.DateTimeField(required=False)\n    details = serializers.CharField(max_length=255, required=False, allow_blank=True, default=\"\")", "test": "hidden: test_unreadable_timestamp_is_rejected"},
            {"file": "tracker/services.py", "anchor": "checkpoint = Checkpoint.objects.create(", "title": "A retried scan crashes the server",
             "why": "The UniqueConstraint on (package, location, status, timestamp) raises IntegrityError. Check for the duplicate first; the README puts this check before the order and transition checks.",
             "fix": "if package.checkpoints.filter(location=location, status=status, timestamp=timestamp).exists():\n    raise TrackingError(\"Duplicate scan.\")", "test": "test_retried_scan_is_rejected_as_a_duplicate"},
            {"file": "tracker/services.py", "anchor": "package.save(update_fields=[\"current_status\"])", "title": "delivered_at is never set",
             "why": "It must be the scan's timestamp, not timezone.now(), and update_fields must include it or it won't be written.",
             "fix": "if status == S.DELIVERED:\n    package.delivered_at = timestamp\npackage.save(update_fields=[\"current_status\", \"delivered_at\"])", "test": "test_delivered_at_is_the_scan_time"},
            {"file": "tracker/services.py", "anchor": "def can_view(user, package):", "title": "Private packages are visible to anyone",
             "why": "can_view() always returns True. Private packages are for the sender and staff only.",
             "fix": "if not package.is_private:\n    return True\nreturn user.is_authenticated and (user.is_staff or user.pk == package.sender_id)", "test": "test_private_package_is_only_visible_to_its_sender"},
        ],
        "prompts": [
            "Walk me through POST /api/packages/<tracking_number>/checkpoints/. What Python type is `timestamp` when it reaches add_checkpoint()?",
            "VALID_TRANSITIONS is defined in tracker/services.py. Where is it used?",
            "In a DRF serializer, how do I parse an ISO 8601 date-time with an offset? What happens to one without an offset when USE_TZ is on?",
            "The model has a UniqueConstraint. What happens on a duplicate create, and how do I return 400 instead?",
        ],
    },
    {
        "id": "support-desk",
        "title": "Support Desk: Repair Tickets and Replies",
        "basis": "Reported Sep 2026 by an on-campus SDE intern candidate (LeetCode): a Django ticketing app where users open tickets and several people reply, 6 tests. Creating tickets and replying were broken; they passed 2/6. Only those symptoms were described, so the rest of this spec is ours.",
        "dir": "07-support-desk", "app": "tickets",
        "files": ["README.md", "tickets/views.py", "tickets/urls.py", "tickets/serializers.py", "tickets/models.py", "tickets/tests/test_tickets.py", "config/settings.py"],
        "bugs": [
            {"file": "tickets/views.py", "anchor": "return Response(serializer.data, status=status.HTTP_201_CREATED)", "title": "New tickets are never saved",
             "why": "post() validates and echoes the input but never calls save(), so there's no id and nothing in the list. Save with the request user as author and return the output serializer.",
             "fix": "ticket = serializer.save(author=request.user)\nreturn Response(TicketSerializer(ticket).data, status=status.HTTP_201_CREATED)", "test": "test_created_ticket_is_saved"},
            {"file": "tickets/urls.py", "anchor": "path(\"tickets/<int:pk>/replies/\", views.TicketDetailView.as_view()", "title": "Replies route to the wrong view (405)",
             "why": "TicketDetailView only has get(), so POST returns 405. ReplyCreateView exists but nothing routes to it.",
             "fix": "path(\"tickets/<int:pk>/replies/\", views.ReplyCreateView.as_view(), name=\"ticket-replies\"),", "test": "test_agent_reply_is_saved_with_the_agent_as_author"},
            {"file": "tickets/views.py", "anchor": "author=ticket.author", "title": "Reply author is the ticket's author",
             "why": "The reply is attributed to the customer who opened the ticket, not the person replying.",
             "fix": "Reply.objects.create(ticket=ticket, author=request.user, body=serializer.validated_data[\"body\"])", "test": "test_agent_reply_is_saved_with_the_agent_as_author"},
            {"file": "tickets/views.py", "anchor": "reply = Reply.objects.create(", "title": "Closed tickets accept replies",
             "why": "Nothing checks the ticket's status before creating the reply.",
             "fix": "if ticket.status == Ticket.Status.CLOSED:\n    return Response({\"detail\": \"Ticket is closed.\"}, status=status.HTTP_400_BAD_REQUEST)", "test": "test_closed_ticket_takes_no_replies"},
            {"file": "tickets/views.py", "anchor": "ticket.save(update_fields=[\"closed_at\"])", "title": "Closing doesn't save the status",
             "why": "update_fields writes only the listed fields. The response looks right (the object in memory is closed) but the database row stays open.",
             "fix": "ticket.save(update_fields=[\"status\", \"closed_at\"])", "test": "test_closing_a_ticket_is_saved"},
            {"file": "tickets/views.py", "anchor": "tickets = Ticket.objects.select_related(\"author\")", "title": "Customers see everyone's tickets",
             "why": "The list never filters by the requesting user. Agents (is_staff) see all; customers only their own.",
             "fix": "def visible_tickets(user):\n    tickets = Ticket.objects.select_related(\"author\")\n    return tickets if user.is_staff else tickets.filter(author=user)", "test": "test_customers_only_see_their_own_tickets"},
            {"file": "tickets/views.py", "anchor": "ticket = get_object_or_404(Ticket, pk=pk)", "all": True, "title": "Detail, reply and close ignore ownership",
             "why": "Fixing the list isn't enough: another customer can still open, reply to or close your ticket by id. Use the same visible_tickets() queryset in every view so it's a 404.",
             "fix": "ticket = get_object_or_404(visible_tickets(request.user), pk=pk)", "test": "hidden: test_another_customers_ticket_does_not_exist_for_you"},
        ],
        "prompts": [
            "POST /api/tickets/<id>/replies/ returns 405. Which view handles that URL, and what methods does it define?",
            "In TicketListCreateView.post, is the ticket ever written to the database?",
            "What does save(update_fields=[...]) do with fields that aren't in the list?",
            "How do I limit a queryset to the current user's rows unless they're staff, and reuse it across several views?",
        ],
    },
]


def find_lines(text, anchor, every=False):
    lines = [i + 1 for i, line in enumerate(text.splitlines()) if anchor in line]
    if not lines:
        first = anchor.splitlines()[0]
        lines = [i + 1 for i, line in enumerate(text.splitlines()) if first in line]
    if not lines:
        raise SystemExit(f"anchor not found: {anchor!r}")
    return lines if every else lines[:1]


def trim_output(out, work):
    out = out.replace(str(work) + "/", "")
    lines, result, hidden = out.splitlines(), [], 0
    i = 0
    while i < len(lines):
        m = re.match(r'  File "([^"]+)"', lines[i])
        if m:
            j = i + 1
            while j < len(lines) and lines[j].startswith("    "):
                j += 1
            if m.group(1).startswith("/"):
                hidden += 1
            else:
                if hidden:
                    result.append(f"  [... {hidden} framework/stdlib frame{'s' if hidden > 1 else ''} hidden ...]")
                    hidden = 0
                result.extend(lines[i:j])
            i = j
            continue
        if hidden:
            result.append(f"  [... {hidden} framework/stdlib frame{'s' if hidden > 1 else ''} hidden ...]")
            hidden = 0
        result.append(lines[i])
        i += 1
    text = "\n".join(result)
    return re.sub(r"\nRan (\d+) tests? in [\d.]+s", r"\nRan \1 tests", text)


def jest_output(d):
    # A scratch copy inside the app folder, so the app's node_modules resolve.
    work = ROOT / ".verify" / "drills" / Path(d["dir"]).name
    shutil.rmtree(work, ignore_errors=True)
    shutil.copytree(REPOS / d["dir"], work)
    try:
        env = {**os.environ, "FORCE_COLOR": "0", "MONGOMS_DOWNLOAD_DIR": str(PROJECT_ROOT / "node_modules/.cache/mongodb-memory-server")}
        p = subprocess.run(["node", str(PROJECT_ROOT / "node_modules/jest/bin/jest.js"), "tests/", "--no-watchman"], cwd=work, capture_output=True, text=True, timeout=300, env=env)
        text = (p.stderr + p.stdout).replace(str(work) + "/", "")
        lines = [l for l in text.splitlines() if not re.match(r"\s+at .*(node_modules|node:internal)", l)]
        return re.sub(r"\nTime:\s+[\d.]+ s.*", "", "\n".join(lines)).strip()
    finally:
        shutil.rmtree(ROOT / ".verify", ignore_errors=True)


def visible_output(d):
    if d.get("stack") == "node":
        return jest_output(d)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp) / d["dir"]
        shutil.copytree(REPOS / d["dir"], work, ignore=shutil.ignore_patterns("__pycache__", "db.sqlite3"))
        p = subprocess.run([sys.executable, "manage.py", "test", d["app"]], cwd=work, capture_output=True, text=True, timeout=300)
        return trim_output(p.stdout + p.stderr, work).strip()


def build(d):
    repo = REPOS / d["dir"]
    entry = {k: d[k] for k in ("id", "title", "basis", "dir", "app")}
    if d.get("stack"):
        entry["stack"] = d["stack"]
    entry["source"] = SOURCE[d["id"]]
    entry["files"] = [{"path": f, "content": (repo / f).read_text()} for f in d["files"]]
    entry["testOutput"] = visible_output(d)
    bugs = []
    for b in d["bugs"]:
        text = (repo / b["file"]).read_text()
        bugs.append({"file": b["file"], "title": b["title"], "why": b["why"], "fix": b["fix"], "test": b["test"], "lines": find_lines(text, b["anchor"], b.get("all", False))})
    entry["bugs"] = bugs
    entry["prompts"] = d["prompts"]
    return entry


def main():
    drills = json.loads(OUT.read_text())
    by_id = {d["id"]: d for d in drills}
    for d in NEW + NODE:
        by_id[d["id"]] = build(d)
        print(f"{d['id']}: {len(d['bugs'])} bugs, lines {[b['lines'] for b in by_id[d['id']]['bugs']]}")
    for k, v in by_id.items():
        v["source"] = SOURCE[k]
    order = list(SOURCE)
    OUT.write_text(json.dumps([by_id[k] for k in order], indent=1, ensure_ascii=False) + "\n")
    print("wrote", OUT.relative_to(ROOT), len(order), "drills")


if __name__ == "__main__":
    main()
