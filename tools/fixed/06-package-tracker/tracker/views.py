from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Package
from .serializers import PackageSerializer


class CheckpointInput(serializers.Serializer):
    location = serializers.CharField(max_length=120)
    status = serializers.ChoiceField(choices=Package.Status.choices)
    timestamp = serializers.DateTimeField(required=False)
    details = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class PackageDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, tracking_number):
        package = get_object_or_404(Package, tracking_number=tracking_number)
        if not services.can_view(request.user, package):
            return Response({"detail": "This package is private."}, status=status.HTTP_403_FORBIDDEN)
        return Response(PackageSerializer(package).data)


class CheckpointCreateView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, tracking_number):
        package = get_object_or_404(Package, tracking_number=tracking_number)
        data = CheckpointInput(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            services.add_checkpoint(package, **data.validated_data)
        except services.TrackingError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        package.refresh_from_db()
        return Response(PackageSerializer(package).data, status=status.HTTP_201_CREATED)
