from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Issue
from .serializers import IssueCreateSerializer, IssueSerializer


class IssueListCreateView(APIView):
    def get(self, request):
        issues = Issue.objects.select_related("team", "parent__team", "assignee").prefetch_related("labels")
        team_key = request.query_params.get("team")
        if team_key:
            issues = issues.filter(team__key=team_key)
        return Response(IssueSerializer(issues, many=True).data)

    def post(self, request):
        serializer = IssueCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        issue = services.create_issue(user=request.user, **serializer.validated_data)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class IssueDetailView(APIView):
    def get(self, request, identifier):
        key, _, number = identifier.rpartition("-")
        if not key or not number.isdigit():
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        issue = get_object_or_404(Issue.objects.select_related("team"), team__key=key, number=int(number))
        return Response(IssueSerializer(issue).data)
