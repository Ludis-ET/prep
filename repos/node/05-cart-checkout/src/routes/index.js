const { Router } = require("express");
const { requireUser } = require("../middleware/auth");
const cart = require("../controllers/cart");

const router = Router();
router.use(requireUser);

router.get("/cart", cart.show);
router.post("/cart/items", cart.addItem);
router.post("/cart/coupon", cart.applyCoupon);
router.post("/cart/checkout", cart.checkout);

module.exports = router;
