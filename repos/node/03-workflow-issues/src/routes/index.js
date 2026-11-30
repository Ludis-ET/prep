const { Router } = require("express");
const { requireUser } = require("../middleware/auth");
const issues = require("../controllers/issues");

const router = Router();
router.use(requireUser);

router.get("/issues", issues.list);
router.post("/issues", issues.create);
router.get("/issues/:identifier", issues.show);

module.exports = router;
