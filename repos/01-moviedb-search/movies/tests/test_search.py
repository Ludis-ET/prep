from rest_framework.test import APITestCase

from .fixtures import PUBLISHED_BEST_FIRST, build_catalog

SEARCH = "/api/movies/search/"
ADVANCED = "/api/movies/advanced-search/"


def titles(response):
    return [movie["title"] for movie in response.json()]


class BasicSearchTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        build_catalog()

    def test_title_search_is_case_insensitive_partial_match(self):
        response = self.client.get(SEARCH, {"q": "dark", "type": "title"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(titles(response), ["The Dark Knight"])

    def test_search_type_is_respected(self):
        response = self.client.get(SEARCH, {"q": "nolan", "type": "title"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(titles(response), [])

        response = self.client.get(SEARCH, {"q": "nolan", "type": "celebs"})
        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(titles(response), ["The Dark Knight", "Interstellar", "Tenet"])

    def test_all_search_returns_each_movie_once(self):
        response = self.client.get(SEARCH, {"q": "smith", "type": "all"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(titles(response), ["Smith Family Reunion"])


class AdvancedSearchTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        build_catalog()

    def test_rating_and_year_ranges_are_inclusive(self):
        response = self.client.get(
            ADVANCED,
            {"min_rating": "7.5", "max_rating": "8.8", "min_year": "2010", "max_year": "2016"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(titles(response), ["Interstellar", "Arrival", "Smith Family Reunion"])

    def test_genres_match_any_and_only_published_movies_are_returned(self):
        response = self.client.get(ADVANCED, {"genres": "Sci-Fi,Comedy"})
        self.assertEqual(response.status_code, 200)
        self.assertCountEqual(
            titles(response),
            ["Interstellar", "Arrival", "Smith Family Reunion", "Tenet", "Barbie"],
        )

    def test_results_are_sorted_by_rating_then_popularity(self):
        response = self.client.get(ADVANCED)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(titles(response), PUBLISHED_BEST_FIRST)
