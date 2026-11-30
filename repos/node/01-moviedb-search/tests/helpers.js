// Test helpers. Don't change them; they're shared by every test suite.
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");

// as(user).get(url) sends the request as that user; as(null) sends it anonymously.
function as(user) {
  const client = {};
  for (const method of ["get", "post", "put", "patch", "delete"]) {
    client[method] = url => {
      const req = request(app)[method](url);
      return user ? req.set("x-user-id", String(user._id)) : req;
    };
  }
  return client;
}

const makeUser = (username, extra = {}) => User.create({ username, ...extra });

module.exports = { app, as, makeUser };
