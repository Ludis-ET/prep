from django.urls import path

from . import views

urlpatterns = [
    path("movies/search/", views.search, name="movie-search"),
    path("movies/advanced-search/", views.advanced, name="movie-advanced-search"),
]
