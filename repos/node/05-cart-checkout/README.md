# Cart & Checkout: Repair Discounts and Stock Checks

**Time limit: 60 minutes.** Stack: Node.js · Express 5 · Mongoose (MongoDB) · Jest + Supertest.

A small store backend: shoppers fill a cart, apply a coupon and check out. QA reports:

- Coupon codes only work when typed in exact upper case.
- A $100 voucher on a $15 order produced an order total of -$85.00.
- Percent coupons are a cent off: $20.30 with 15% off shows a $3.04 discount.
- Quantity `0` or `"two"` quietly adds one item instead of being rejected.
- Checking out more units than are in stock succeeds, and stock goes negative.
- After a successful checkout the cart still has its items and coupon.
- Deactivated coupons still work.

Fix the backend so it matches the specification.

## Rules

- Do **not** edit anything in `tests/` or this README.
- You may change any other file. The models are correct; money is stored in whole cents.

## Run the tests

```bash
npm test               # visible tests (6)
npm run test:edge      # edge-case suite (read-only, safe to open)
npm run test:grader    # hidden grader tests: run these only when you're done
```

The tests start an in-memory MongoDB by themselves; you don't need a database running.

## Project layout

`src/routes` → `src/controllers/cart.js` (request handling) → `src/services/cart.js` (cart, coupon and
checkout logic) → `src/models`. `src/services/money.js` formats cents as strings.

## Specification

Every endpoint needs a user: send the user's id in the `x-user-id` header (missing or unknown → `401`).
Each user has exactly one cart. Errors are `{"error": "<message>"}`. Money values in responses are
strings with two decimals (`"17.25"`).

### `GET /api/cart`

```json
{"items": [{"item": "6650...", "title": "Lamp", "price": "20.30", "quantity": 1}],
 "coupon": "PROMO15", "subtotal": "20.30", "discount": "3.05", "total": "17.25"}
```

Lines are listed in the order they were added. `coupon` is the applied code or `null`.

### `POST /api/cart/items`: add an item

Body: `{"itemId": "6650...", "quantity": 2}`.

- `itemId` is required → otherwise `400`. A malformed or unknown id → `404`.
- `quantity` is optional (default `1`) and must be a whole number **≥ 1**. A string of digits such as
  `"2"` is fine; anything else (`0`, `-1`, `2.5`, `"two"`, `null`, `""`) → `400`.
- Adding an item that is already in the cart increases that line's quantity; a cart never has two
  lines for the same item.
- `201` with the cart line. Stock is **not** checked here, only at checkout.

### `POST /api/cart/coupon`

Body: `{"code": "save10"}`. The code is matched **ignoring case and surrounding spaces**. Unknown, blank
or **inactive** coupons → `400` with `{"error": "Invalid coupon."}`, and the cart keeps whatever coupon it
had. On success `200` with `{"coupon": "<code as stored>"}`. Applying a coupon replaces the previous one.

### Discount rules

The discount is worked out from the current cart every time, in whole cents:

1. If the subtotal is **below** the coupon's `minSpendCents`, the discount is `0` (the coupon stays on the
   cart and starts to apply once the subtotal reaches it; reaching it exactly counts).
2. `fixed` coupons take `amountCents` off. `percent` coupons take `subtotal × percent / 100`, **rounded
   half up to a whole cent** (304.5 → 305 cents, so $3.05).
3. The discount is never more than the subtotal, so the total is never negative.
4. `total = subtotal − discount`, using the rounded discount, so the three numbers always add up.

### `POST /api/cart/checkout`

- Empty cart → `400` with `{"error": "Cart is empty."}`.
- Any line with more units than the item's stock → `400` with `{"error": "Not enough stock for <item title>."}`.
- Checkout is **all or nothing**: when it fails, no stock changes, no order is created, and the cart
  (lines and coupon) is left exactly as it was.
- On success: `201` with `{"id", "total", "discount", "createdAt"}`; each item's stock goes down by the
  quantity bought; the cart is emptied and its coupon removed.
