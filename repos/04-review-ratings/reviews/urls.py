from django.urls import path

from . import views

urlpatterns = [
    path("products/<int:product_id>/reviews/", views.ProductReviewListCreateView.as_view(), name="product-reviews"),
    path("products/<int:product_id>/summary/", views.ProductSummaryView.as_view(), name="product-summary"),
    path("reviews/<int:pk>/replies/", views.ReplyCreateView.as_view(), name="review-replies"),
    path("reviews/<int:pk>/hide/", views.HideReviewView.as_view(), name="review-hide"),
]
