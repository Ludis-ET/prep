from django.conf import settings
from django.db import models
from django.utils import timezone

class Package(models.Model):
    class Status(models.TextChoices):
        CREATED = 'CREATED', 'Created'
        PICKED_UP = 'PICKED_UP', 'Picked Up'
        IN_TRANSIT = 'IN_TRANSIT', 'In Transit'
        OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY', 'Out for Delivery'
        DELIVERED = 'DELIVERED', 'Delivered'
        EXCEPTION = 'EXCEPTION', 'Exception'

    tracking_number = models.CharField(max_length=50, unique=True)
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_packages')
    recipient_name = models.CharField(max_length=150)
    current_status = models.CharField(max_length=30, choices=Status.choices, default=Status.CREATED)
    is_private = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    delivered_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f'{self.tracking_number} ({self.current_status})'

class Checkpoint(models.Model):
    package = models.ForeignKey(Package, on_delete=models.CASCADE, related_name='checkpoints')
    location = models.CharField(max_length=120)
    status = models.CharField(max_length=30, choices=Package.Status.choices)
    timestamp = models.DateTimeField(default=timezone.now)
    details = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        ordering = ['timestamp', 'id']
        constraints = [
            models.UniqueConstraint(fields=['package', 'location', 'status', 'timestamp'], name='unique_package_checkpoint')
        ]
