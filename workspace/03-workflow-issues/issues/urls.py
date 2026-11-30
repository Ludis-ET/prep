from django.urls import path

from . import views

urlpatterns = [
    path("issues/", views.IssueListCreateView.as_view(), name="issue-list"),
    path("issues/<str:identifier>/", views.IssueDetailView.as_view(), name="issue-detail"),
]
