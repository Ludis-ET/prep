from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Reply, Ticket
from .serializers import (
    ReplyInputSerializer,
    ReplySerializer,
    TicketDetailSerializer,
    TicketInputSerializer,
    TicketSerializer,
)


def visible_tickets(user):
    tickets = Ticket.objects.select_related("author")
    return tickets if user.is_staff else tickets.filter(author=user)


class TicketListCreateView(APIView):
    def get(self, request):
        tickets = visible_tickets(request.user)
        wanted = request.query_params.get("status")
        if wanted:
            if wanted not in Ticket.Status.values:
                return Response({"detail": "Unknown status."}, status=status.HTTP_400_BAD_REQUEST)
            tickets = tickets.filter(status=wanted)
        return Response(TicketSerializer(tickets, many=True).data)

    def post(self, request):
        serializer = TicketInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save(author=request.user)
        return Response(TicketSerializer(ticket).data, status=status.HTTP_201_CREATED)


class TicketDetailView(APIView):
    def get(self, request, pk):
        ticket = get_object_or_404(visible_tickets(request.user), pk=pk)
        return Response(TicketDetailSerializer(ticket).data)


class ReplyCreateView(APIView):
    def post(self, request, pk):
        ticket = get_object_or_404(visible_tickets(request.user), pk=pk)
        serializer = ReplyInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if ticket.status == Ticket.Status.CLOSED:
            return Response({"detail": "Ticket is closed."}, status=status.HTTP_400_BAD_REQUEST)
        reply = Reply.objects.create(ticket=ticket, author=request.user, body=serializer.validated_data["body"])
        return Response(ReplySerializer(reply).data, status=status.HTTP_201_CREATED)


class CloseTicketView(APIView):
    def post(self, request, pk):
        ticket = get_object_or_404(visible_tickets(request.user), pk=pk)
        if ticket.status == Ticket.Status.CLOSED:
            return Response({"detail": "Ticket is already closed."}, status=status.HTTP_400_BAD_REQUEST)
        ticket.status = Ticket.Status.CLOSED
        ticket.closed_at = timezone.now()
        ticket.save(update_fields=["status", "closed_at"])
        return Response(TicketDetailSerializer(ticket).data)
