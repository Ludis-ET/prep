const { Router } = require("express");
const { optionalUser, requireStaff } = require("../middleware/auth");
const packages = require("../controllers/packages");

const router = Router();

router.get("/packages/:trackingNumber", optionalUser, packages.show);
router.post("/packages/:trackingNumber/checkpoints", requireStaff, packages.addCheckpoint);

module.exports = router;
