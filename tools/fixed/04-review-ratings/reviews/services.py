"""Business rules for reviews. See README.md."""
import re
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Avg
from django.utils import timezone

from .models import Reply, Review

BANNED = {"scam", "fake", "spam", "garbage"}
MAX_REVIEWS_PER_MINUTE = 3


class ReviewError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def is_clean(text):
    return not any(re.search(rf"\b{re.escape(word)}\b", text, re.IGNORECASE) for word in BANNED)


def check_rate_limit(user):
    since = timezone.now() - timedelta(seconds=60)
    recent = Review.objects.filter(author=user, created_at__gte=since).count()
    if recent >= MAX_REVIEWS_PER_MINUTE:
        raise ReviewError("Too many reviews. Try again in a minute.", status=429)


def create_review(*, user, product, rating, body):
    check_rate_limit(user)
    if not is_clean(body):
        raise ReviewError("Review contains inappropriate language.")
    if Review.objects.filter(product=product, author=user).exists():
        raise ReviewError("You already reviewed this product.")
    return Review.objects.create(product=product, author=user, rating=rating, body=body)


def add_reply(*, user, review, body):
    return Reply.objects.create(review=review, author=user, body=body)


def product_summary(product):
    reviews = Review.objects.filter(product=product, is_hidden=False)
    count = reviews.count()
    if count == 0:
        return {"count": 0, "average": None}
    average = reviews.aggregate(a=Avg("rating"))["a"]
    rounded = Decimal(str(average)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
    return {"count": count, "average": float(rounded)}
