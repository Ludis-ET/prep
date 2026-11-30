from rest_framework import serializers

from .models import Reply, Review


class ReviewInputSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    body = serializers.CharField()


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    reply_count = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["id", "author", "rating", "body", "is_hidden", "reply_count", "created_at"]

    def get_reply_count(self, review):
        return review.replies.count()


class ReplySerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    body = serializers.CharField()

    class Meta:
        model = Reply
        fields = ["id", "author", "body"]
