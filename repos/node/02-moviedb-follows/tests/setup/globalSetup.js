// Starts one in-memory MongoDB for the whole test run.
const { MongoMemoryServer } = require("mongodb-memory-server");

module.exports = async () => {
  const mongod = await MongoMemoryServer.create();
  globalThis.__MONGOD__ = mongod;
  process.env.MONGO_URI = mongod.getUri();
  // The tests run in a non-UTC time zone on purpose: real servers aren't always on UTC.
  process.env.TZ = "Asia/Kolkata";
};
