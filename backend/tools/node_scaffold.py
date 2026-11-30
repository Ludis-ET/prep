"""Writes the shared scaffolding (identical in every Node repo) into repos/node/<dir>.

    python3 backend/tools/node_scaffold.py 07-support-desk "support-desk"

Repo-specific code (models, routes, controllers, services, README, tests) is written by hand.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FILES = {
"src/app.js": '''const express = require("express");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errors");

const app = express();
app.use(express.json());
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
''',
"src/server.js": '''// Starts the API against a real MongoDB. The tests don't use this file.
const mongoose = require("mongoose");
const app = require("./app");

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/__DB__";
const port = Number(process.env.PORT) || 3000;

mongoose.connect(uri).then(() => {
  app.listen(port, () => console.log(`API listening on http://127.0.0.1:${port}`));
});
''',
"src/middleware/auth.js": '''const mongoose = require("mongoose");
const User = require("../models/User");

// A request says who is calling with the x-user-id header (a user id).
async function loadUser(req) {
  const id = req.get("x-user-id");
  if (!id || !mongoose.isValidObjectId(id)) return null;
  return User.findById(id);
}

async function requireUser(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  req.user = user;
  next();
}

async function requireStaff(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required." });
  if (!user.isStaff) return res.status(403).json({ error: "Staff only." });
  req.user = user;
  next();
}

// Sets req.user when the header names a real user, and carries on either way.
async function optionalUser(req, res, next) {
  req.user = await loadUser(req);
  next();
}

module.exports = { requireUser, requireStaff, optionalUser };
''',
"src/middleware/errors.js": '''const mongoose = require("mongoose");

class HttpError extends Error {
  // errors: optional { field: message } for validation failures
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function notFound(req, res) {
  res.status(404).json({ error: `Cannot ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json(err.errors ? { error: err.message, errors: err.errors } : { error: err.message });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
    return res.status(400).json({ error: "Validation failed.", errors });
  }
  if (err instanceof mongoose.Error.CastError) return res.status(400).json({ error: `Invalid value for ${err.path}.` });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body is not valid JSON." });
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
}

module.exports = { HttpError, notFound, errorHandler };
''',
"src/models/toJSON.js": '''// Shared JSON shape for documents: "id" instead of "_id", no "__v".
module.exports = {
  versionKey: false,
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};
''',
"src/models/User.js": '''const { Schema, model } = require("mongoose");
const toJSON = require("./toJSON");

const userSchema = new Schema({
  username: { type: String, required: true, unique: true, trim: true },
  isStaff: { type: Boolean, default: false },
});
userSchema.set("toJSON", toJSON);

module.exports = model("User", userSchema);
''',
"src/utils/findOr404.js": '''const mongoose = require("mongoose");
const { HttpError } = require("../middleware/errors");

// Loads a document by id; a malformed or unknown id is a 404.
async function findOr404(Model, id, message = "Not found.") {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, message);
  const doc = await Model.findById(id);
  if (!doc) throw new HttpError(404, message);
  return doc;
}

module.exports = findOr404;
''',
"tests/setup/globalSetup.js": '''// Starts one in-memory MongoDB for the whole test run.
const { MongoMemoryServer } = require("mongodb-memory-server");

module.exports = async () => {
  const mongod = await MongoMemoryServer.create();
  globalThis.__MONGOD__ = mongod;
  process.env.MONGO_URI = mongod.getUri();
  // The tests run in a non-UTC time zone on purpose: real servers aren't always on UTC.
  process.env.TZ = "Asia/Kolkata";
};
''',
"tests/setup/globalTeardown.js": '''module.exports = async () => {
  if (globalThis.__MONGOD__) await globalThis.__MONGOD__.stop();
};
''',
"tests/setup/db.js": '''// Each test file gets its own database, emptied before every test.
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
''',
"tests/helpers.js": '''// Test helpers. Don't change them; they're shared by every test suite.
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
''',
}


def package_json(name):
    return json.dumps({
        "name": name,
        "private": True,
        "version": "1.0.0",
        "type": "commonjs",
        "main": "src/server.js",
        "scripts": {
            "start": "node src/server.js",
            "test": "jest tests/",
            "test:edge": "jest edge/",
            "test:grader": "jest grader/",
        },
        "dependencies": {"express": "^5.3.0", "mongoose": "~9.8.1"},
        "devDependencies": {"jest": "^30.5.2", "mongodb-memory-server": "^11.4.0", "supertest": "^7.3.2"},
        "config": {"mongodbMemoryServer": {"downloadDir": "../../../node_modules/.cache/mongodb-memory-server"}},
        "jest": {
            "testEnvironment": "node",
            "globalSetup": "<rootDir>/tests/setup/globalSetup.js",
            "globalTeardown": "<rootDir>/tests/setup/globalTeardown.js",
            "setupFilesAfterEnv": ["<rootDir>/tests/setup/db.js"],
            "testTimeout": 20000,
        },
    }, indent=2) + "\n"


def main():
    folder, name = sys.argv[1], sys.argv[2]
    repo = ROOT / "repos" / "node" / folder
    for rel, text in FILES.items():
        path = repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text.replace("__DB__", name))
    (repo / "package.json").write_text(package_json(name))
    for d in ("edge", "grader"):
        (repo / d).mkdir(exist_ok=True)
    print("scaffold written:", repo.relative_to(ROOT))


if __name__ == "__main__":
    main()
