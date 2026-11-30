const Ticket = require("../models/Ticket");
const Reply = require("../models/Reply");
const findOr404 = require("../utils/findOr404");
const { HttpError } = require("../middleware/errors");
const { ticketJSON, replyJSON } = require("../serializers");

const STATUSES = ["open", "closed"];

async function replyCounts(ticketIds) {
  const rows = await Reply.aggregate([
    { $match: { ticket: { $in: ticketIds } } },
    { $group: { _id: "$ticket", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map(row => [String(row._id), row.count]));
}

async function loadTicket(req) {
  const ticket = await findOr404(Ticket, req.params.id, "Ticket not found.");
  await ticket.populate("author");
  return ticket;
}

async function detailJSON(ticket) {
  const replies = await Reply.find({ ticket: ticket._id }).populate("author").sort({ createdAt: 1, _id: 1 });
  return { ...ticketJSON(ticket, replies.length), replies: replies.map(replyJSON) };
}

// GET /api/tickets
async function list(req, res) {
  const filter = {};
  const { status } = req.query;
  if (status) {
    if (!STATUSES.includes(status)) throw new HttpError(400, "Unknown status.");
    filter.status = status;
  }
  const tickets = await Ticket.find(filter).populate("author").sort({ createdAt: -1, _id: -1 });
  const counts = await replyCounts(tickets.map(t => t._id));
  res.json(tickets.map(t => ticketJSON(t, counts.get(String(t._id)) || 0)));
}

// POST /api/tickets
async function create(req, res) {
  const { title, description, priority } = req.body;
  const ticket = new Ticket({ title, description, priority, author: req.user._id });
  await ticket.validate();
  ticket.author = req.user;
  res.status(201).json(ticketJSON(ticket, 0));
}

// GET /api/tickets/:id
async function detail(req, res) {
  const ticket = await loadTicket(req);
  res.json(await detailJSON(ticket));
}

// POST /api/tickets/:id/replies
async function addReply(req, res) {
  const ticket = await loadTicket(req);
  const reply = await Reply.create({ ticket: ticket._id, author: ticket.author, body: req.body.body });
  await reply.populate("author");
  res.status(201).json(replyJSON(reply));
}

// POST /api/tickets/:id/close
async function close(req, res) {
  const ticket = await loadTicket(req);
  if (ticket.status === "closed") throw new HttpError(400, "Ticket is already closed.");
  ticket.status = "closed";
  ticket.closedAt = new Date();
  await Ticket.updateOne({ _id: ticket._id }, { closedAt: ticket.closedAt });
  res.json(await detailJSON(ticket));
}

module.exports = { list, create, detail, addReply, close };
