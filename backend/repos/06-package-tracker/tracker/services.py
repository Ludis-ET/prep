"""Checkpoint rules. See README.md."""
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
    return True


def add_checkpoint(package, location, status, timestamp=None, details=""):
    checkpoint = Checkpoint.objects.create(
        package=package,
        location=location,
        status=status,
        timestamp=timestamp or timezone.now(),
        details=details,
    )
    package.current_status = status
    package.save(update_fields=["current_status"])
    return checkpoint
