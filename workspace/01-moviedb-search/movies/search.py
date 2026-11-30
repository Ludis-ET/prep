"""Query building for basic and advanced movie search.

The rules every function here must follow are in README.md.
"""
from django.db.models import Q

from .models import Movie

SEARCH_TYPES = ("all", "title", "celebs")

# Results are always ordered best first.
ORDERING = ("-rating", "-popularity")


def published_movies():
    return Movie.objects.filter(is_published=True)


def _matches(field, text):
    """Q object that matches `text` against `field`."""
    return Q(**{f"{field}__icontains": text})


def basic_search(query, search_type="all"):
    query = query.strip()

    if search_type == "title":
        condition = _matches("title", query)
    elif search_type == "celebs":
        condition = (
            _matches("cast__name", query)
            | _matches("directors__name", query)
            | _matches("writers__name", query)
        )

    else:
        condition = (
            _matches("title", query)
            | _matches("description", query)
            | _matches("cast__name", query)
            | _matches("directors__name", query)
            | _matches("writers__name", query)
        )

    return published_movies().filter(condition).order_by(*ORDERING).distinct()


def _apply_range(queryset, field, low, high):
    """Keep rows whose `field` is between low and high (both optional)."""
    if low is not None:
        queryset = queryset.filter(**{f"{field}__gte": low})
    if high is not None:
        queryset = queryset.filter(**{f"{field}__lte": high})
    return queryset


def advanced_search(filters):
    queryset = Movie.objects.filter(is_published=True)

    if filters.get("genres"):
        genres = filters["genres"].split(",")
        genres = [genre.strip() for genre in genres]
        queryset = queryset.filter(genres__name__in=genres)
    queryset = _apply_range(queryset, "rating", filters.get("min_rating"), filters.get("max_rating"))
    queryset = _apply_range(queryset, "release_year", filters.get("min_year"), filters.get("max_year"))

    if filters.get("director"):
        queryset = queryset.filter(
            directors__name__icontains=filters["director"]
        )
    if filters.get("writer"):
        queryset = queryset.filter(writers__name__icontains=filters["writer"])
    return queryset.distinct().order_by(*ORDERING)
