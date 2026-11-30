// Response shapes. `author` must be populated before calling these.
function reviewJSON(review, replyCount = review.replyCount) {
  return {
    id: String(review._id),
    author: review.author.username,
    rating: review.rating,
    body: review.body,
    isHidden: review.isHidden,
    replyCount,
    createdAt: review.createdAt,
  };
}

function replyJSON(reply) {
  return { id: String(reply._id), author: reply.author.username, body: reply.body };
}

module.exports = { reviewJSON, replyJSON };
