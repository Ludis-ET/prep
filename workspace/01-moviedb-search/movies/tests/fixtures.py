"""Shared test data. Helpers may be fixed, but do not change test assertions."""
from movies.models import Genre, Movie, Person


def build_catalog():
    g = {name: Genre.objects.create(name=name) for name in ["Action", "Comedy", "Crime", "Drama", "Sci-Fi"]}
    p = {
        name: Person.objects.create(name=name)
        for name in [
            "Christopher Nolan", "Jonathan Nolan", "Christian Bale", "Heath Ledger",
            "Matthew McConaughey", "Anne Hathaway", "Denis Villeneuve", "Amy Adams",
            "Greta Gerwig", "Margot Robbie", "Ryan Gosling", "Will Smith", "Maggie Smith",
            "John David Washington",
        ]
    }

    def movie(title, year, rating, popularity, genres, directors=(), writers=(), cast=(),
              description="", published=True):
        m = Movie.objects.create(
            title=title, release_year=year, rating=rating, popularity=popularity,
            description=description, is_published=published,
        )
        m.genres.set([g[x] for x in genres])
        m.directors.set([p[x] for x in directors])
        m.writers.set([p[x] for x in writers])
        m.cast.set([p[x] for x in cast])
        return m

    movie("The Dark Knight", 2008, 9.0, 950, ["Action", "Crime", "Drama"],
          directors=["Christopher Nolan"], writers=["Jonathan Nolan", "Christopher Nolan"],
          cast=["Christian Bale", "Heath Ledger"], description="Batman faces the Joker in Gotham.")
    movie("Interstellar", 2014, 8.7, 900, ["Sci-Fi", "Drama"],
          directors=["Christopher Nolan"], writers=["Jonathan Nolan"],
          cast=["Matthew McConaughey", "Anne Hathaway"],
          description="Explorers travel through a wormhole to save humanity.")
    movie("Arrival", 2016, 7.9, 600, ["Sci-Fi", "Drama"],
          directors=["Denis Villeneuve"], cast=["Amy Adams"],
          description="A linguist decodes an alien language.")
    movie("Smith Family Reunion", 2012, 7.9, 300, ["Comedy", "Drama"],
          cast=["Will Smith", "Maggie Smith"], description="Two Smiths, one awkward weekend.")
    movie("Tenet", 2020, 7.3, 700, ["Action", "Sci-Fi"],
          directors=["Christopher Nolan"], writers=["Christopher Nolan"],
          cast=["John David Washington"], description="Time runs backwards for a secret agent.")
    movie("Barbie", 2023, 6.8, 880, ["Comedy"],
          directors=["Greta Gerwig"], writers=["Greta Gerwig"],
          cast=["Margot Robbie", "Ryan Gosling"], description="A doll leaves Barbieland for the real world.")
    # Unpublished movies must never appear in any result.
    movie("Dark Waters Rising", 2019, 8.1, 100, ["Drama"], cast=["Christian Bale"],
          description="Unreleased director's cut.", published=False)
    movie("Moonfall Directors Cut", 2022, 8.0, 50, ["Sci-Fi"], directors=["Denis Villeneuve"],
          description="Unreleased.", published=False)


PUBLISHED_BEST_FIRST = [
    "The Dark Knight",       # 9.0
    "Interstellar",          # 8.7
    "Arrival",               # 7.9, popularity 600
    "Smith Family Reunion",  # 7.9, popularity 300
    "Tenet",                 # 7.3
    "Barbie",                # 6.8
]
