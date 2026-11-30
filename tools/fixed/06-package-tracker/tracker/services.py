"""Checkpoint rules. See README.md."""
from django.db import transaction
from django.utils import timezone

from .models import Checkpoint, Package

S = Package.Status
VALID_TRANSITIONS = {
    S.CREATED: {S.PICKED_UP, S.EXCEPTION},
    S.PICKED_UP: {S.IN_TRANSIT, S.EXCEPTION},
    S.IN_TRANSIT: {S.IN_TRANSIT, S.OUT_FOR_DELIVERY, S.EXCEPTION},
    S.OUT_FOR_DELIVERY: {S.DELIVERED, S.EXCEPTION},
    S.EXCEPTION: {S.IN_TRANSIT, S.OUT_FOR_DELIVERY},
    S.DELIVERED: set(),
}


class TrackingError(Exception):
    pass


def can_view(user, package):
    if not package.is_private:
        return True
    return user.is_authenticated and (user.is_staff or user.pk == package.sender_id)


def add_checkpoint(package, location, status, timestamp=None, details=""):
    timestamp = timestamp or timezone.now()
    with transaction.atomic():
        if package.checkpoints.filter(location=location, status=status, timestamp=timestamp).exists():
            raise TrackingError("Duplicate scan.")
        latest = package.checkpoints.order_by("-timestamp", "-id").first()
        if latest and timestamp < latest.timestamp:
            raise TrackingError("Scan is older than the latest checkpoint.")
        if status not in VALID_TRANSITIONS[package.current_status]:
            raise TrackingError(f"Cannot go from {package.current_status} to {status}.")
        checkpoint = Checkpoint.objects.create(
            package=package, location=location, status=status, timestamp=timestamp, details=details
        )
        package.current_status = status
        if status == S.DELIVERED:
            package.delivered_at = timestamp
        package.save(update_fields=["current_status", "delivered_at"])
    return checkpoint
