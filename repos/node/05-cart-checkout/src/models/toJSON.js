// Shared JSON shape for documents: "id" instead of "_id", no "__v".
module.exports = {
  versionKey: false,
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};
