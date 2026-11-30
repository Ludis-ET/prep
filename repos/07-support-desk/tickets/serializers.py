from rest_framework import serializers

from .models import Reply, Ticket


class ReplySerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)

    class Meta:
        model = Reply
        fields = ["id", "author", "body", "created_at"]


class TicketSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    reply_count = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = ["id", "title", "description", "priority", "status", "author", "reply_count", "created_at", "closed_at"]

    def get_reply_count(self, ticket):
        return ticket.replies.count()


class TicketDetailSerializer(TicketSerializer):
    replies = ReplySerializer(many=True, read_only=True)

    class Meta(TicketSerializer.Meta):
        fields = TicketSerializer.Meta.fields + ["replies"]


class TicketInputSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ["title", "description", "priority"]


class ReplyInputSerializer(serializers.Serializer):
    body = serializers.CharField()
