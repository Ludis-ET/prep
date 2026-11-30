from django.db import models


class Genre(models.Model):
    name = models.CharField(max_length=50, unique=True)

    def __str__(self):
        return self.name


class Person(models.Model):
    name = models.CharField(max_length=120)

    def __str__(self):
        return self.name


class Movie(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    release_year = models.PositiveIntegerField()
    rating = models.FloatField(help_text="Average user rating, 0.0 to 10.0")
    popularity = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=False)

    genres = models.ManyToManyField(Genre, related_name="movies", blank=True)
    directors = models.ManyToManyField(Person, related_name="directed", blank=True)
    writers = models.ManyToManyField(Person, related_name="written", blank=True)
    cast = models.ManyToManyField(Person, related_name="acted_in", blank=True)

    def __str__(self):
        return f"{self.title} ({self.release_year})"
