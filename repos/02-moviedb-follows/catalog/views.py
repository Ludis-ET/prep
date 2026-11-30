from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Actor, Movie
from .serializers import (
    ActorSerializer,
    MovieCreateSerializer,
    MovieSerializer,
    NotificationSerializer,
)


class FollowView(APIView):
    def post(self, request, actor_id):
        actor = get_object_or_404(Actor, pk=actor_id)
        try:
            services.follow_actor(request.user, actor)
        except services.AlreadyFollowing:
            return Response({"detail": "You already follow this actor."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": f"You now follow {actor.name}."}, status=status.HTTP_201_CREATED)

    def delete(self, request, actor_id):
        actor = get_object_or_404(Actor, pk=actor_id)
        if not services.unfollow_actor(request.user, actor):
            return Response({"detail": "You do not follow this actor."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


class FollowingListView(APIView):
    def get(self, request):
        actors = Actor.objects.filter(followers__user=request.user).order_by("name")
        return Response(ActorSerializer(actors, many=True).data)


class AdminMovieListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        serializer = MovieCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        movie = services.create_movie(serializer.validated_data["title"], serializer.validated_data["actor_ids"])
        return Response(MovieSerializer(movie).data, status=status.HTTP_201_CREATED)


class AdminMovieDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        movie = get_object_or_404(Movie, pk=pk)
        return Response(MovieSerializer(movie).data)


class PublishMovieView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        movie = get_object_or_404(Movie, pk=pk)
        try:
            services.publish_movie(movie)
        except services.AlreadyPublished:
            return Response({"detail": "Movie is already published."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(MovieSerializer(movie).data)


class NotificationListView(APIView):
    def get(self, request):
        notifications = request.user.notifications.select_related("movie", "actor")
        return Response(
            {
                "unread_count": services.unread_count(request.user),
                "results": NotificationSerializer(notifications, many=True).data,
            }
        )


class UnreadCountView(APIView):
    def get(self, request):
        return Response({"unread_count": services.unread_count(request.user)})


class MarkReadView(APIView):
    def post(self, request, pk):
        notification = services.mark_read(request.user, pk)
        notification.refresh_from_db()
        return Response(NotificationSerializer(notification).data)
