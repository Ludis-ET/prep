from django.urls import path

from . import views

urlpatterns = [
    path("actors/<int:actor_id>/follow/", views.FollowView.as_view(), name="actor-follow"),
    path("me/following/", views.FollowingListView.as_view(), name="me-following"),
    path("me/notifications/", views.NotificationListView.as_view(), name="me-notifications"),
    path("me/notifications/unread-count/", views.UnreadCountView.as_view(), name="me-unread-count"),
    path("me/notifications/<int:pk>/read/", views.MarkReadView.as_view(), name="me-notification-read"),
    path("admin/movies/", views.AdminMovieListCreateView.as_view(), name="admin-movies"),
    path("admin/movies/<int:pk>/", views.AdminMovieDetailView.as_view(), name="admin-movie-detail"),
    path("admin/movies/<int:pk>/publish/", views.AdminMovieDetailView.as_view(), name="admin-movie-publish"),
]
