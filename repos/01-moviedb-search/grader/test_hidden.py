"""Hidden grader tests. Don't open this file until you've finished the task.

Run with:  python manage.py test grader
"""
from rest_framework.test import APITestCase

from movies.tests.fixtures import build_catalog

SEARCH = "/api/movies/search/"
ADVANCED = "/api/movies/advanced-search/"


def titles(response):
    return [movie["title"] for movie in response.json()]


class HiddenSearchTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        build_catalog()

    def test_all_search_includes_description(self):
        response = self.client.get(SEARCH, {"q": "WORMHOLE"})
        self.assertEqual(titles(response), ["Interstellar"])

    def test_celebs_search_includes_directors(self):
        response = self.client.get(SEARCH, {"q": "gerwig", "type": "celebs"})
        self.assertEqual(titles(response), ["Barbie"])

    def test_default_type_is_all(self):
        response = self.client.get(SEARCH, {"q": "joker"})
        self.assertEqual(titles(response), ["The Dark Knight"])

    def test_blank_query_and_unknown_type_are_rejected(self):
        self.assertEqual(self.client.get(SEARCH, {"q": "   "}).status_code, 400)
        self.assertEqual(self.client.get(SEARCH, {"q": "x", "type": "plot"}).status_code, 400)

    def test_writer_filter(self):
        response = self.client.get(ADVANCED, {"writer": "jonathan"})
        self.assertCountEqual(titles(response), ["The Dark Knight", "Interstellar"])

    def test_director_filter_is_case_insensitive_partial(self):
        response = self.client.get(ADVANCED, {"director": "VILLENEUVE"})
        self.assertEqual(titles(response), ["Arrival"])

    def test_filters_combine_with_and(self):
        response = self.client.get(ADVANCED, {"genres": "Sci-Fi", "director": "nolan", "min_year": "2015"})
        self.assertEqual(titles(response), ["Tenet"])

    def test_genre_names_with_spaces_after_commas(self):
        response = self.client.get(ADVANCED, {"genres": "Crime, Comedy"})
        self.assertEqual(titles(response), ["The Dark Knight", "Smith Family Reunion", "Barbie"])

    def test_min_greater_than_max_is_rejected(self):
        self.assertEqual(self.client.get(ADVANCED, {"min_rating": "9", "max_rating": "7"}).status_code, 400)
        self.assertEqual(self.client.get(ADVANCED, {"min_year": "2020", "max_year": "2010"}).status_code, 400)

    def test_non_numeric_filters_are_rejected(self):
        self.assertEqual(self.client.get(ADVANCED, {"min_rating": "high"}).status_code, 400)
