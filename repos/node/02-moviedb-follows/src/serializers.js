const actorJSON = actor => ({ id: String(actor._id), name: actor.name });

// `actors` must be populated.
function movieJSON(movie) {
  return { id: String(movie._id), title: movie.title, actors: movie.actors.map(actorJSON), isPublished: movie.isPublished };
}

// `actor` and `movie` must be populated.
function notificationJSON(n) {
  return {
    id: String(n._id),
    message: n.message,
    movie: { id: String(n.movie._id), title: n.movie.title },
    actor: actorJSON(n.actor),
    isRead: n.isRead,
    createdAt: n.createdAt,
  };
}

module.exports = { actorJSON, movieJSON, notificationJSON };
