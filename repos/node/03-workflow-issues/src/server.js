// Starts the API against a real MongoDB. The tests don't use this file.
const mongoose = require("mongoose");
const app = require("./app");

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/workflow-issues";
const port = Number(process.env.PORT) || 3000;

mongoose.connect(uri).then(() => {
  app.listen(port, () => console.log(`API listening on http://127.0.0.1:${port}`));
});
