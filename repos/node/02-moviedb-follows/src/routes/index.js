const { Router } = require("express");
const { requireUser, requireStaff } = require("../middleware/auth");
const follows = require("../controllers/follows");
const admin = require("../controllers/admin");
const notifications = require("../controllers/notifications");

const router = Router();

router.post("/actors/:id/follow", requireUser, follows.follow);
router.delete("/actors/:id/follow", requireUser, follows.unfollow);
router.get("/me/following", requireUser, follows.following);

router.post("/admin/movies", requireStaff, admin.createMovie);
router.post("/admin/movies/:id/publish", requireUser, admin.publish);

router.get("/me/notifications", requireUser, notifications.list);
router.get("/me/notifications/:id", requireUser, notifications.show);
router.get("/me/notifications/unread-count", requireUser, notifications.unreadCount);
router.post("/me/notifications/:id/read", requireUser, notifications.markRead);

module.exports = router;
