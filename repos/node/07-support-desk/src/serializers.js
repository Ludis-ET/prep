// Response shapes. `author` must be populated before calling these.
function ticketJSON(ticket, replyCount) {
  return {
    id: String(ticket._id),
    title: ticket.title,
    description: ticket.description,
    priority: ticket.priority,
    status: ticket.status,
    author: ticket.author.username,
    replyCount,
    createdAt: ticket.createdAt,
    closedAt: ticket.closedAt,
  };
}

function replyJSON(reply) {
  return { id: String(reply._id), author: reply.author.username, body: reply.body, createdAt: reply.createdAt };
}

module.exports = { ticketJSON, replyJSON };
