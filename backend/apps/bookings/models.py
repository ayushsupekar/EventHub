from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from apps.events.models import Event


class BookingStatus(models.TextChoices):
    CONFIRMED = "CONFIRMED", "Confirmed"
    CANCELLED = "CANCELLED", "Cancelled"


class Booking(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="bookings"
    )
    event = models.ForeignKey(Event, on_delete=models.PROTECT, related_name="bookings")
    tickets = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    seat_numbers = models.JSONField(default=list, blank=True)
    total_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    booked_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=10,
        choices=BookingStatus.choices,
        default=BookingStatus.CONFIRMED,
        db_index=True,
    )
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["user", "status"], name="booking_user_status_idx"),
            models.Index(fields=["event", "status"], name="booking_event_status_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(tickets__gte=1),
                name="booking_tickets_gte_one",
            ),
            models.CheckConstraint(
                condition=models.Q(total_price__gte=0),
                name="booking_total_price_gte_zero",
            ),
        ]

    def __str__(self):
        return f"Booking {self.id}: {self.event.name}"
