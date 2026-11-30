from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Item
from .serializers import CartItemSerializer, OrderSerializer


class CartView(APIView):
    def get(self, request):
        cart = services.get_or_create_cart(request.user)
        totals = services.calculate_totals(cart)
        return Response({
            "items": CartItemSerializer(cart.items.select_related("item").order_by("id"), many=True).data,
            "coupon": cart.coupon.code if cart.coupon else None,
            "subtotal": str(totals["subtotal"]),
            "discount": str(totals["discount"]),
            "total": str(totals["total"]),
        })

    def post(self, request):
        cart = services.get_or_create_cart(request.user)
        quantity = int(request.data.get("quantity", 1))
        try:
            line = services.add_to_cart(cart, request.data.get("item_id"), quantity)
        except Item.DoesNotExist:
            return Response({"detail": "Item not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(CartItemSerializer(line).data, status=status.HTTP_201_CREATED)


class ApplyCouponView(APIView):
    def post(self, request):
        cart = services.get_or_create_cart(request.user)
        code = str(request.data.get("code") or "").strip()
        try:
            coupon = services.apply_coupon(cart, code)
        except services.CartError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"coupon": coupon.code})


class CheckoutView(APIView):
    def post(self, request):
        try:
            order = services.checkout(request.user)
        except services.CartError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
