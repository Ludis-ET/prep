const { Router } = require("express");
const { requireUser, requireStaff } = require("../middleware/auth");
const reviews = require("../controllers/reviews");

const router = Router();

router.get("/products/:id/reviews", requireUser, reviews.list);
router.post("/products/:id/reviews", requireUser, reviews.create);
router.get("/products/:id/summary", requireUser, reviews.summary);
router.post("/reviews/:id/replies", requireUser, reviews.reply);
router.post("/reviews/:id/hide", requireStaff, reviews.hide);

module.exports = router;
