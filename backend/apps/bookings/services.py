from decimal import Decimal

from django.core.exceptions import ObjectDoesNotExist
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.events.models import Event

from .exceptions import (
    BookingConflictError,
    EventUnavailableError,
    InsufficientSeatsError,
)
from .models import Booking, BookingStatus

MAX_POSITIVE_INT = 2_147_483_647


def validate_positive_whole_number(value: int, *, field_name: str, label: str):
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValidationError(
            {field_name: f"{label} must be a whole number of at least 1."}
        )
    if value > MAX_POSITIVE_INT:
        raise ValidationError(
            {field_name: f"{label} cannot exceed {MAX_POSITIVE_INT}."}
        )


def validate_ticket_quantity(tickets: int):
    validate_positive_whole_number(
        tickets, field_name="tickets", label="Ticket quantity"
    )


@transaction.atomic
def create_direct_booking(*, user, event_id: int, tickets: int):
    validate_ticket_quantity(tickets)
    event = Event.objects.select_for_update().get(pk=event_id)

    if event.date_time <= timezone.now():
        raise EventUnavailableError("The event has already started.")
    if tickets > event.seats_available:
        raise InsufficientSeatsError(
            f"Only {event.seats_available} seats are available."
        )

    total_price = (event.ticket_price * Decimal(tickets)).quantize(Decimal("0.01"))
    booking = Booking.objects.create(
        user=user,
        event=event,
        tickets=tickets,
        total_price=total_price,
        status=BookingStatus.CONFIRMED,
    )
    Event.objects.filter(pk=event.pk).update(
        seats_available=F("seats_available") - tickets
    )
    return booking


@transaction.atomic
def cancel_booking(*, user, booking_id: int):
    booking = (
        Booking.objects.select_for_update().select_related("event").get(pk=booking_id)
    )
    if booking.user_id != user.id:
        raise PermissionDenied("You do not own this booking.")
    if booking.status == BookingStatus.CANCELLED:
        raise BookingConflictError("The booking is already cancelled.")
    if booking.event.date_time <= timezone.now():
        raise BookingConflictError(
            "Bookings cannot be cancelled after the event starts."
        )

    event = Event.objects.select_for_update().get(pk=booking.event_id)
    booking.status = BookingStatus.CANCELLED
    booking.cancelled_at = timezone.now()
    booking.save(update_fields=["status", "cancelled_at"])
    Event.objects.filter(pk=event.pk).update(
        seats_available=F("seats_available") + booking.tickets
    )
    try:
        payment = booking.payment
    except ObjectDoesNotExist:
        payment = None
    if payment and payment.payment_status == "SUCCESS":
        payment.payment_status = "REFUNDED"
        payment.refunded_at = timezone.now()
        payment.save(update_fields=["payment_status", "refunded_at", "updated_at"])
    return booking


@transaction.atomic
def add_event_seats(*, event_id: int, seats: int):
    validate_positive_whole_number(seats, field_name="seats", label="Seat quantity")
    event = Event.objects.select_for_update().get(pk=event_id)
    if event.seats_available + seats > MAX_POSITIVE_INT:
        raise ValidationError(
            {"seats": f"Total seats available cannot exceed {MAX_POSITIVE_INT}."}
        )
    Event.objects.filter(pk=event.pk).update(
        seats_available=F("seats_available") + seats
    )
    event.refresh_from_db()
    return event
