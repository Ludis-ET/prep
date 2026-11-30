from rest_framework import serializers

from .models import Actor, Movie, Notification


class ActorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Actor
        fields = ["id", "name"]


class MovieSerializer(serializers.ModelSerializer):
    actors = ActorSerializer(many=True, read_only=True)

    class Meta:
        model = Movie
        fields = ["id", "title", "actors", "is_published"]


class MovieCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    actor_ids = serializers.PrimaryKeyRelatedField(queryset=Actor.objects.all(), many=True)


class NotificationSerializer(serializers.ModelSerializer):
    movie = serializers.CharField(source="movie.title", read_only=True)
    actor = serializers.CharField(source="actor.name", read_only=True)
    message = serializers.CharField(source="actor.name", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "message", "movie", "actor", "is_read", "created_at"]
