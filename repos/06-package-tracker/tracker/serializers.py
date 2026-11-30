from rest_framework import serializers
from .models import Checkpoint, Package

class CheckpointSerializer(serializers.ModelSerializer):
    class Meta:
        model = Checkpoint
        fields = ['id', 'location', 'status', 'timestamp', 'details']

class PackageSerializer(serializers.ModelSerializer):
    checkpoints = CheckpointSerializer(many=True, read_only=True)

    class Meta:
        model = Package
        fields = [
            'id', 'tracking_number', 'recipient_name',
            'current_status', 'is_private', 'created_at',
            'delivered_at', 'checkpoints'
        ]
