from django.urls import include, path

urlpatterns = [
    path("api/", include("cart.urls")),
]
