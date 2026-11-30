from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .models import Product, Review
from .serializers import ReplySerializer, ReviewInputSerializer, ReviewSerializer


class ProductReviewListCreateView(APIView):
    def get(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        reviews = product.reviews.filter(is_hidden=False).select_related("author")
        return Response(ReviewSerializer(reviews, many=True).data)

    def post(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        data = ReviewInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            review = services.create_review(user=request.user, product=product, **data.validated_data)
        except services.ReviewError as e:
            return Response({"detail": str(e)}, status=e.status)
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


class ReplyCreateView(APIView):
    def post(self, request, pk):
        review = get_object_or_404(Review, pk=pk, is_hidden=False)
        data = ReplySerializer(data=request.data)
        data.is_valid(raise_exception=True)
        reply = services.add_reply(user=request.user, review=review, body=data.validated_data["body"])
        return Response(ReplySerializer(reply).data, status=status.HTTP_201_CREATED)


class ProductSummaryView(APIView):
    def get(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        return Response(services.product_summary(product))


class HideReviewView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        if review.is_hidden:
            return Response({"detail": "Already hidden."}, status=status.HTTP_400_BAD_REQUEST)
        review.is_hidden = True
        review.save(update_fields=["is_hidden"])
        return Response(ReviewSerializer(review).data)
