from django.core.validators import MinValueValidator
from django.db import models
from django.db.models.functions import Lower


class ArtistCategory(models.TextChoices):
    COMEDY = "comedy", "Comedy"
    CONCERT = "concert", "Concert"
    THEATRE = "theatre", "Theatre"
    OTHER = "other", "Other"


class EventCategory(models.TextChoices):
    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"
    COMEDY = "comedy", "Comedy"
    WORKSHOP = "workshop", "Workshop"
    FESTIVAL = "festival", "Festival"
    MOVIE = "movie", "Movie"
    OTHER = "other", "Other"


class Event(models.Model):
    event_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=255)
    venue = models.CharField(max_length=255)
    city = models.CharField(max_length=100, blank=True, db_index=True)
    state = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)
    poster_url = models.URLField(blank=True)
    banner_url = models.URLField(blank=True)
    category = models.CharField(max_length=20, choices=EventCategory.choices)
    date_time = models.DateTimeField(db_index=True)
    ticket_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    seats_available = models.PositiveIntegerField(validators=[MinValueValidator(0)])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["category", "date_time"], name="event_category_date_idx"
            ),
            models.Index(fields=["city", "date_time"], name="event_city_date_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ticket_price__gte=0),
                name="event_ticket_price_gte_zero",
            ),
            models.CheckConstraint(
                condition=models.Q(seats_available__gte=0),
                name="event_seats_available_gte_zero",
            ),
            models.UniqueConstraint(
                Lower("event_code"),
                name="event_code_ci_unique",
            ),
        ]

    def save(self, *args, **kwargs):
        if self.event_code:
            self.event_code = self.event_code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.event_code} - {self.name}"


class Artist(models.Model):
    slug = models.SlugField(max_length=100, unique=True)
    name = models.CharField(max_length=255)
    profile_image = models.URLField(blank=True)
    banner_image = models.URLField(blank=True)
    biography = models.TextField(blank=True)
    category = models.CharField(
        max_length=20,
        choices=ArtistCategory.choices,
        default=ArtistCategory.COMEDY,
        db_index=True,
    )
    languages = models.CharField(max_length=255, blank=True)
    profession = models.CharField(max_length=255, blank=True)
    events = models.ManyToManyField(Event, blank=True, related_name="artists")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
