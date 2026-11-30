const mongoose = require("mongoose");
const { HttpError } = require("../middleware/errors");

// Loads a document by id; a malformed or unknown id is a 404.
async function findOr404(Model, id, message = "Not found.") {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, message);
  const doc = await Model.findById(id);
  if (!doc) throw new HttpError(404, message);
  return doc;
}

module.exports = findOr404;
