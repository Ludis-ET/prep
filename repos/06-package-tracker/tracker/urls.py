from django.urls import path

from . import views

urlpatterns = [
    path("packages/<str:tracking_number>/", views.PackageDetailView.as_view(), name="package-detail"),
    path("packages/<str:tracking_number>/checkpoints/", views.CheckpointCreateView.as_view(), name="checkpoint-create"),
]
