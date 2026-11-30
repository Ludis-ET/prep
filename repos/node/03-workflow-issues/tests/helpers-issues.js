// Data and shortcuts shared by this repo's test suites. Don't change them.
const { as, makeUser } = require("./helpers");
const Team = require("../src/models/Team");
const Label = require("../src/models/Label");

async function setup() {
  const alice = await makeUser("alice");
  const bob = await makeUser("bob");
  const [eng, des, ops] = await Team.create([{ name: "Engineering", key: "ENG" }, { name: "Design", key: "DES" }, { name: "Operations", key: "OPS" }]);
  const [bug, ui] = await Label.create([{ name: "bug" }, { name: "ui" }]);
  return { alice, bob, eng, des, ops, bug, ui };
}

const create = (user, body) => as(user).post("/api/issues").send(body);

module.exports = { setup, create };
