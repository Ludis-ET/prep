from rest_framework import serializers
from .models import Cart, CartItem, Item, Order

class ItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = Item
        fields = ["id", "title", "price", "stock"]

class CartItemSerializer(serializers.ModelSerializer):
    title = serializers.CharField(source="item.title", read_only=True)
    price = serializers.DecimalField(source="item.price", max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "item", "title", "price", "quantity"]

class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["id", "total_amount", "discount_applied", "created_at"]
