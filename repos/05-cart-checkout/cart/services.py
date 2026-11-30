"""Business logic for cart and checkout. See README.md."""
from decimal import ROUND_HALF_UP, Decimal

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
    try:
        coupon = Coupon.objects.get(code=code)
    except Coupon.DoesNotExist:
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
            discount = subtotal * coupon.discount_value / 100
        else:
            discount = coupon.discount_value
    total = subtotal - discount
    return {
        "subtotal": subtotal.quantize(CENT),
        "discount": discount.quantize(CENT, rounding=ROUND_HALF_UP),
        "total": total.quantize(CENT),
    }


def checkout(user):
    cart = get_or_create_cart(user)
    lines = list(cart.items.select_related("item").order_by("id"))
    if not lines:
        raise CartError("Cart is empty.")
    totals = calculate_totals(cart)
    for line in lines:
        line.item.stock -= line.quantity
        line.item.save()
    order = Order.objects.create(user=user, total_amount=totals["total"], discount_applied=totals["discount"])
    cart.items.all().delete()
    cart.coupon = None
    cart.save()
    return order
