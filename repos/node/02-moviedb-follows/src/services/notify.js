const Follow = require("../models/Follow");
const Notification = require("../models/Notification");

// When a movie is published: one notification per user per followed actor in the movie.
async function notifyFollowers(movie) {
  const follows = await Follow.find({ actor: { $in: movie.actors } });
  const notified = new Set();
  for (const follow of follows) {
    const userId = String(follow.user);
    if (notified.has(userId)) continue;
    notified.add(userId);
    await Notification.create({
      user: follow.user,
      actor: follow.actor,
      movie: movie._id,
      message: `${follow.actor.name} has a new movie: ${movie.title}`,
    });
  }
}

module.exports = { notifyFollowers };
