const { Router } = require("express");
const { requireUser } = require("../middleware/auth");
const tickets = require("../controllers/tickets");

const router = Router();
router.use(requireUser);

router.get("/tickets", tickets.list);
router.post("/tickets", tickets.create);
router.get("/tickets/:id", tickets.detail);
router.post("/tickets/:id/replies", tickets.addReply);
router.post("/tickets/:id/close", tickets.close);

module.exports = router;
