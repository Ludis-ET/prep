const Item = require("../models/Item");
const findOr404 = require("../utils/findOr404");
const { HttpError } = require("../middleware/errors");
const service = require("../services/cart");
const { money } = require("../services/money");

function lineJSON(line) {
  return { item: String(line.item._id), title: line.item.title, price: money(line.item.priceCents), quantity: line.quantity };
}

// GET /api/cart
async function show(req, res) {
  const cart = await service.getCart(req.user._id);
  const { subtotal, discount, total } = service.totals(cart);
  res.json({
    items: cart.items.map(lineJSON),
    coupon: cart.coupon ? cart.coupon.code : null,
    subtotal: money(subtotal),
    discount: money(discount),
    total: money(total),
  });
}

// undefined -> 1; a whole number >= 1 (or a string of digits) -> that number; anything else -> null
function parseQuantity(raw) {
  if (raw === undefined) return 1;
  const value = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw;
  return Number.isInteger(value) && value >= 1 ? value : null;
}

// POST /api/cart/items
async function addItem(req, res) {
  const quantity = parseQuantity(req.body.quantity);
  if (quantity === null) throw new HttpError(400, "Quantity must be a whole number of at least 1.");
  if (req.body.itemId === undefined || req.body.itemId === null || req.body.itemId === "") {
    throw new HttpError(400, "itemId is required.");
  }
  const item = await findOr404(Item, req.body.itemId, "Item not found.");
  const line = await service.addItem(req.user._id, item, quantity);
  res.status(201).json(lineJSON(line));
}

// POST /api/cart/coupon
async function applyCoupon(req, res) {
  const code = typeof req.body.code === "string" ? req.body.code.trim() : "";
  const coupon = await service.applyCoupon(req.user._id, code);
  res.json({ coupon: coupon.code });
}

// POST /api/cart/checkout
async function checkout(req, res) {
  const order = await service.checkout(req.user._id);
  res.status(201).json({ id: String(order._id), total: money(order.totalCents), discount: money(order.discountCents), createdAt: order.createdAt });
}

module.exports = { show, addItem, applyCoupon, checkout };
