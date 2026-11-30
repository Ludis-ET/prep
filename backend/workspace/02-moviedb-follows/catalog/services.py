"""Business rules for follows, movie launches and notifications. See README.md."""
from django.db import transaction
from django.shortcuts import get_object_or_404

from .models import Follow, Movie, Notification


class AlreadyFollowing(Exception):
    pass


class AlreadyPublished(Exception):
    pass


def follow_actor(user, actor):
    if Follow.objects.filter(user=user, actor=actor).exists():
        raise AlreadyFollowing()
    follow = Follow.objects.create(user=user, actor=actor)
    return follow


def unfollow_actor(user, actor):
    """Return True if a follow was removed."""
    deleted, _ = Follow.objects.filter(user=user,actor=actor).delete()
    return deleted > 0


def notification_message(actor, movie):
    return f"{actor.name} has a new movie: {movie.title}"


def notify_followers(movie):
    """Create one notification per (follower, followed actor in this movie)."""
    notifications = []
    for actor in movie.actors.all():
        for follow in actor.followers.select_related("user"):
            notifications.append(
                Notification(
                    user=follow.user,
                    actor=actor,
                    movie=movie,
                    message=notification_message(actor, movie),
                )
            )
    Notification.objects.bulk_create(notifications)
    return len(notifications)


@transaction.atomic
def create_movie(title, actors):
    movie = Movie.objects.create(title=title)
    notify_followers(movie)
    movie.actors.set(actors)
    return movie


@transaction.atomic
def publish_movie(movie):
    if movie.is_published:
        raise AlreadyPublished()
    movie.is_published = True
    movie.save(update_fields=["is_published"])
    return movie


def unread_count(user):
    return Notification.objects.filter(user=user).count()


def mark_read(user, notification_id):
    notification = get_object_or_404(Notification, pk=notification_id, user=user)
    Notification.objects.filter(movie=notification.movie).update(is_read=True)
    return notification
