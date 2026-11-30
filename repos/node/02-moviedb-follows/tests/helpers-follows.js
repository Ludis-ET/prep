// Data and shortcuts shared by this repo's test suites. Don't change them.
const { as, makeUser } = require("./helpers");
const Actor = require("../src/models/Actor");

async function setup() {
  const users = {
    alice: await makeUser("alice"),
    bob: await makeUser("bob"),
    admin: await makeUser("admin", { isStaff: true }),
  };
  const [keanu, carrie, laurence] = await Actor.create([{ name: "Keanu Reeves" }, { name: "Carrie-Anne Moss" }, { name: "Laurence Fishburne" }]);
  return { ...users, keanu, carrie, laurence };
}

const follow = (user, actor) => as(user).post(`/api/actors/${actor.id}/follow`);
const unfollow = (user, actor) => as(user).delete(`/api/actors/${actor.id}/follow`);
const createMovie = (admin, title, actors) => as(admin).post("/api/admin/movies").send({ title, actorIds: actors.map(a => a.id) });
const publish = (admin, movieId) => as(admin).post(`/api/admin/movies/${movieId}/publish`);
const notifications = async user => (await as(user).get("/api/me/notifications")).body;

module.exports = { setup, follow, unfollow, createMovie, publish, notifications };
