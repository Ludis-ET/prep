from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Package
from .serializers import PackageSerializer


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
        location = request.data.get("location")
        new_status = request.data.get("status")
        if not location or not new_status:
            return Response({"detail": "location and status are required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            services.add_checkpoint(
                package,
                location,
                new_status,
                timestamp=request.data.get("timestamp"),
                details=request.data.get("details", ""),
            )
        except services.TrackingError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        package.refresh_from_db()
        return Response(PackageSerializer(package).data, status=status.HTTP_201_CREATED)
