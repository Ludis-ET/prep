"""Edge cases for the search API. Every rule here comes from README.md.

Run with:  python manage.py test edge
"""
from rest_framework.test import APITestCase

from movies.tests.fixtures import PUBLISHED_BEST_FIRST, build_catalog

SEARCH = "/api/movies/search/"
ADVANCED = "/api/movies/advanced-search/"


def titles(response):
    return [movie["title"] for movie in response.json()]


class BasicSearchEdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        build_catalog()

    def test_surrounding_spaces_in_query_are_ignored(self):
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "   dark   ", "type": "title"})), ["The Dark Knight"])

    def test_match_inside_a_word(self):
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "ARK", "type": "title"})), ["The Dark Knight"])

    def test_sql_wildcards_are_treated_literally(self):
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "%"})), [])
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "_"})), [])

    def test_non_ascii_query_does_not_crash(self):
        response = self.client.get(SEARCH, {"q": "é"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_type_values_are_exact(self):
        self.assertEqual(self.client.get(SEARCH, {"q": "dark", "type": "TITLE"}).status_code, 400)
        self.assertEqual(self.client.get(SEARCH, {"q": "dark", "type": ""}).status_code, 400)

    def test_missing_q_is_rejected(self):
        self.assertEqual(self.client.get(SEARCH).status_code, 400)

    def test_celebs_search_ignores_titles(self):
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "interstellar", "type": "celebs"})), [])

    def test_unpublished_cast_matches_stay_hidden(self):
        # Christian Bale is also in an unpublished movie.
        self.assertEqual(titles(self.client.get(SEARCH, {"q": "bale"})), ["The Dark Knight"])

    def test_query_matching_everything_is_sorted_and_unique(self):
        result = titles(self.client.get(SEARCH, {"q": "e"}))
        self.assertEqual(len(result), len(set(result)))
        self.assertEqual(result, [t for t in PUBLISHED_BEST_FIRST if t in result])

    def test_response_shape(self):
        movie = self.client.get(SEARCH, {"q": "arrival"}).json()[0]
        for field in ["id", "title", "description", "release_year", "rating", "popularity", "genres", "directors", "writers", "cast"]:
            self.assertIn(field, movie)
        self.assertCountEqual(movie["genres"], ["Sci-Fi", "Drama"])
        self.assertEqual(movie["cast"], ["Amy Adams"])


class AdvancedSearchEdgeCases(APITestCase):
    @classmethod
    def setUpTestData(cls):
        build_catalog()

    def test_empty_items_in_genre_list_are_ignored(self):
        self.assertCountEqual(titles(self.client.get(ADVANCED, {"genres": ",Sci-Fi,,"})), ["Interstellar", "Arrival", "Tenet"])

    def test_unknown_genre_returns_nothing(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"genres": "Horror"})), [])

    def test_repeated_genre_returns_each_movie_once(self):
        result = titles(self.client.get(ADVANCED, {"genres": "Drama,Drama"}))
        self.assertEqual(len(result), len(set(result)))
        self.assertCountEqual(result, ["The Dark Knight", "Interstellar", "Arrival", "Smith Family Reunion"])

    def test_min_equals_max_is_inclusive(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"min_rating": "7.9", "max_rating": "7.9"})), ["Arrival", "Smith Family Reunion"])

    def test_full_rating_range(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"min_rating": "0", "max_rating": "10"})), PUBLISHED_BEST_FIRST)

    def test_only_a_lower_year_bound(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"min_year": "2020"})), ["Tenet", "Barbie"])

    def test_only_an_upper_year_bound(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"max_year": "2008"})), ["The Dark Knight"])

    def test_fractional_year_is_rejected(self):
        self.assertEqual(self.client.get(ADVANCED, {"min_year": "2010.5"}).status_code, 400)

    def test_blank_numbers_count_as_not_given(self):
        self.assertEqual(titles(self.client.get(ADVANCED, {"min_rating": "", "max_year": " "})), PUBLISHED_BEST_FIRST)

    def test_director_and_writer_together(self):
        self.assertCountEqual(titles(self.client.get(ADVANCED, {"director": "nolan", "writer": "jonathan"})), ["The Dark Knight", "Interstellar"])

    def test_every_filter_at_once(self):
        response = self.client.get(ADVANCED, {"genres": "Action,Drama", "min_rating": "7", "max_rating": "9",
                                              "min_year": "2008", "max_year": "2020", "director": "nolan", "writer": "nolan"})
        self.assertEqual(titles(response), ["The Dark Knight", "Interstellar", "Tenet"])
