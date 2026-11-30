const Cart = require("../models/Cart");
const Coupon = require("../models/Coupon");
const Item = require("../models/Item");
const Order = require("../models/Order");
const { HttpError } = require("../middleware/errors");

async function getCart(userId) {
  const cart = (await Cart.findOne({ user: userId })) || (await Cart.create({ user: userId }));
  await cart.populate(["items.item", "coupon"]);
  return cart;
}

function totals(cart) {
  const subtotal = cart.items.reduce((sum, line) => sum + line.item.priceCents * line.quantity, 0);
  let discount = 0;
  const coupon = cart.coupon;
  if (coupon && subtotal >= coupon.minSpendCents) {
    discount = coupon.type === "percent" ? Math.round((subtotal * coupon.percent) / 100) : coupon.amountCents;
    discount = Math.min(discount, subtotal);
  }
  return { subtotal, discount, total: subtotal - discount };
}

async function addItem(userId, item, quantity) {
  const cart = await getCart(userId);
  const line = cart.items.find(l => l.item._id.equals(item._id));
  if (line) line.quantity += quantity;
  else cart.items.push({ item: item._id, quantity });
  await cart.save();
  await cart.populate("items.item");
  return cart.items.find(l => l.item._id.equals(item._id));
}

async function applyCoupon(userId, code) {
  const cart = await getCart(userId);
  const coupon = code ? await Coupon.findOne({ code: code.toUpperCase(), isActive: true }) : null;
  if (!coupon) throw new HttpError(400, "Invalid coupon.");
  cart.coupon = coupon;
  await cart.save();
  return coupon;
}

async function checkout(userId) {
  const cart = await getCart(userId);
  if (!cart.items.length) throw new HttpError(400, "Cart is empty.");
  // All or nothing: check every line before changing anything.
  for (const line of cart.items) {
    if (line.quantity > line.item.stock) throw new HttpError(400, `Not enough stock for ${line.item.title}.`);
  }
  const { total, discount } = totals(cart);
  for (const line of cart.items) {
    await Item.updateOne({ _id: line.item._id }, { $inc: { stock: -line.quantity } });
  }
  const order = await Order.create({
    user: userId,
    lines: cart.items.map(l => ({ item: l.item._id, title: l.item.title, priceCents: l.item.priceCents, quantity: l.quantity })),
    totalCents: total,
    discountCents: discount,
  });
  cart.items = [];
  cart.coupon = null;
  await cart.save();
  return order;
}

module.exports = { getCart, totals, addItem, applyCoupon, checkout };
