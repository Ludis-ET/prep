from django.urls import path
from . import views

urlpatterns = [
    path("cart/", views.CartView.as_view(), name="cart-detail"),
    path("cart/coupon/", views.ApplyCouponView.as_view(), name="apply-coupon"),
    path("cart/checkout/", views.CheckoutView.as_view(), name="checkout"),
]
