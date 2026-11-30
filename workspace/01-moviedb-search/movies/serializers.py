from rest_framework import serializers

from .models import Movie


class MovieSerializer(serializers.ModelSerializer):
    genres = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    directors = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    writers = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    cast = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")

    class Meta:
        model = Movie
        fields = [
            "id",
            "title",
            "description",
            "release_year",
            "rating",
            "popularity",
            "genres",
            "directors",
            "writers",
            "cast",
        ]
