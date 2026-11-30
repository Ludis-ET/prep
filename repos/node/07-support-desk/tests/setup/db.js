// Each test file gets its own database, emptied before every test.
const mongoose = require("mongoose");

beforeAll(async () => {
  const name = `test-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  await mongoose.connect(process.env.MONGO_URI, { dbName: name });
  await Promise.all(Object.values(mongoose.models).map(m => m.init()));
});

beforeEach(async () => {
  for (const collection of await mongoose.connection.db.collections()) await collection.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
