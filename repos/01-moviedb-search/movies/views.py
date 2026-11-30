from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .search import SEARCH_TYPES, advanced_search, basic_search
from .serializers import MovieSerializer


@api_view(["GET"])
def search(request):
    query = request.query_params.get("q", "")
    search_type = request.query_params.get("search_type", "all")

    if not query.strip():
        return Response(
            {"detail": "Query parameter 'q' is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if search_type not in SEARCH_TYPES:
        return Response(
            {"detail": f"type must be one of {', '.join(SEARCH_TYPES)}."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    movies = basic_search(query, search_type)
    return Response(MovieSerializer(movies, many=True).data)


def _number(raw, cast):
    if raw is None or raw.strip() == "":
        return None
    return cast(raw)


def _text(raw):
    if raw is None or raw.strip() == "":
        return None
    return raw.strip()


@api_view(["GET"])
def advanced(request):
    params = request.query_params
    try:
        filters = {
            "genres": params.get("genres"),
            "min_rating": _number(params.get("min_rating"), float),
            "max_rating": _number(params.get("max_rating"), float),
            "min_year": _number(params.get("min_year"), int),
            "max_year": _number(params.get("max_year"), int),
            "director": _text(params.get("director")),
            "writer": _text(params.get("writer")),
        }
    except ValueError:
        return Response(
            {"detail": "Rating and year filters must be numbers."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    for low, high in (("min_rating", "max_rating"), ("min_year", "max_year")):
        if filters[low] is not None and filters[high] is not None and filters[low] > filters[high]:
            return Response(
                {"detail": f"{low} cannot be greater than {high}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    movies = advanced_search(filters)
    return Response(MovieSerializer(movies, many=True).data)
