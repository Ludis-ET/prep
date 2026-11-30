# Cart & Checkout: Repair Discounts and Stock Checks

**Time limit: 60 minutes.** Stack: Python 3 · Django · Django REST Framework.

A small store backend: shoppers fill a cart, apply a coupon and check out. QA reports:

- Coupon codes only work when typed in exact uppercase.
- A $100 voucher on a $15 order produced an order total of -$85.00.
- Percent coupons are sometimes a cent off: $20.30 with 15% off shows a $3.05 discount but a $17.26 total.
- Adding an item with quantity 0 leaves an empty line in the cart, and quantity `"two"` crashes the server.
- Checking out more units than are in stock crashes the server.
- Deactivated coupons still work.
- After a failed checkout, stock for other items in the cart had already gone down.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit the test assertions in `cart/tests/test_cart.py`, and do not edit this README.
- You may change any other file. Models are correct and need no migration.

## Run the tests

```bash
python manage.py test cart             # visible tests (6)
python manage.py test cart -v 2
python manage.py test edge             # edge-case suite (read-only, safe to open)
python manage.py test grader           # hidden grader tests: run these only when you're done
```

## Specification

Every endpoint needs an authenticated user, and each user has exactly one cart. Money values in
responses are strings with two decimals (`"17.25"`).

### `GET /api/cart/`

```json
{"items": [{"id": 1, "item": 7, "title": "Lamp", "price": "20.30", "quantity": 1}],
 "coupon": "PROMO15", "subtotal": "20.30", "discount": "3.05", "total": "17.25"}
```

Lines are listed in the order they were added. `coupon` is the applied code or `null`.

### `POST /api/cart/`: add an item

Body: `{"item_id": 7, "quantity": 2}`.

- `item_id` is required and must be an integer → otherwise `400`. No such item → `404`.
- `quantity` is optional (default `1`) and must be a whole number **≥ 1** (a numeric string such
  as `"2"` is fine) → otherwise `400`.
- Adding an item that is already in the cart increases that line's quantity; a cart never has two
  lines for the same item.
- `201` with the cart line. Stock is **not** checked here, only at checkout.

### `POST /api/cart/coupon/`

Body: `{"code": "save10"}`. The code is matched **ignoring case and surrounding spaces**.
Unknown, blank or **inactive** coupons → `400` with `{"detail": "Invalid coupon."}`, and the cart
keeps whatever coupon it had. On success `200` with `{"coupon": "<code as stored>"}`. Applying a
coupon replaces the previous one.

### Discount rules

The discount is recomputed from the current cart every time:

1. If the subtotal is **below** the coupon's `min_spend`, the discount is `0.00` (the coupon stays on
   the cart and starts to apply once the subtotal reaches `min_spend`; reaching it exactly counts).
2. `fixed` coupons take `discount_value` off. `percent` coupons take `subtotal × discount_value / 100`,
   **rounded half up to the cent** (3.045 → 3.05).
3. The discount is never more than the subtotal, so the total is never negative.
4. `total = subtotal − discount`, using the rounded discount, so the three numbers always add up.

### `POST /api/cart/checkout/`

- Empty cart → `400` with `{"detail": "Cart is empty."}`.
- Any line with more units than the item's stock → `400` with
  `{"detail": "Not enough stock for <item title>."}`.
- Checkout is **all or nothing**: when it fails, no stock changes, no order is created, and the cart
  (lines and coupon) is left exactly as it was.
- On success: `201` with `{"id", "total_amount", "discount_applied", "created_at"}`; each item's stock
  goes down by the quantity bought; the cart is emptied and its coupon removed.
