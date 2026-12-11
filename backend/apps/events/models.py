from django.core.validators import MinValueValidator
from django.db import models


class EventCategory(models.TextChoices):
    CONCERT = "concert", "Concert"
    CONFERENCE = "conference", "Conference"
    SPORTS = "sports", "Sports"
    THEATRE = "theatre", "Theatre"
    COMEDY = "comedy", "Comedy"
    WORKSHOP = "workshop", "Workshop"
    FESTIVAL = "festival", "Festival"
    OTHER = "other", "Other"


class Event(models.Model):
    event_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=255)
    venue = models.CharField(max_length=255)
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
        ]

    def __str__(self):
        return f"{self.event_code} - {self.name}"
