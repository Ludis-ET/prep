"""Business logic for cart and checkout. See README.md."""
from decimal import ROUND_HALF_UP, Decimal

from django.db import transaction
from django.db.models import F

from .models import Cart, CartItem, Coupon, Item, Order

CENT = Decimal("0.01")


class CartError(Exception):
    pass


def get_or_create_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def add_to_cart(cart, item_id, quantity=1):
    item = Item.objects.get(pk=item_id)
    line, created = CartItem.objects.get_or_create(cart=cart, item=item, defaults={"quantity": quantity})
    if not created:
        line.quantity += quantity
        line.save()
    return line


def apply_coupon(cart, code):
    code = code.strip()
    coupon = Coupon.objects.filter(code__iexact=code, is_active=True).first() if code else None
    if coupon is None:
        raise CartError("Invalid coupon.")
    cart.coupon = coupon
    cart.save()
    return coupon


def calculate_totals(cart):
    subtotal = sum((line.item.price * line.quantity for line in cart.items.select_related("item")), Decimal("0.00"))
    discount = Decimal("0.00")
    coupon = cart.coupon
    if coupon and subtotal >= coupon.min_spend:
        if coupon.discount_type == Coupon.DiscountType.PERCENT:
            discount = (subtotal * coupon.discount_value / 100).quantize(CENT, rounding=ROUND_HALF_UP)
        else:
            discount = coupon.discount_value
        discount = min(discount, subtotal)
    return {
        "subtotal": subtotal.quantize(CENT),
        "discount": discount.quantize(CENT),
        "total": (subtotal - discount).quantize(CENT),
    }


def checkout(user):
    with transaction.atomic():
        cart = get_or_create_cart(user)
        lines = list(cart.items.select_related("item").order_by("id"))
        if not lines:
            raise CartError("Cart is empty.")
        for line in lines:
            if line.quantity > line.item.stock:
                raise CartError(f"Not enough stock for {line.item.title}.")
        totals = calculate_totals(cart)
        for line in lines:
            Item.objects.filter(pk=line.item_id).update(stock=F("stock") - line.quantity)
        order = Order.objects.create(user=user, total_amount=totals["total"], discount_applied=totals["discount"])
        cart.items.all().delete()
        cart.coupon = None
        cart.save()
    return order
