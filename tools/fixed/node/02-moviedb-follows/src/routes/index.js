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
router.post("/admin/movies/:id/publish", requireStaff, admin.publish);

router.get("/me/notifications", requireUser, notifications.list);
// The fixed path must come before "/:id", or Express matches "unread-count" as an id.
router.get("/me/notifications/unread-count", requireUser, notifications.unreadCount);
router.get("/me/notifications/:id", requireUser, notifications.show);
router.post("/me/notifications/:id/read", requireUser, notifications.markRead);

module.exports = router;
