import re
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
SEAT_CODE_RE = re.compile(r"^[A-Z]{1,2}[1-9][0-9]{0,3}$")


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


def normalize_and_validate_seat_numbers(seat_numbers, tickets: int) -> list[str]:
    if seat_numbers is None:
        return []
    if not isinstance(seat_numbers, list):
        raise ValidationError(
            {"seat_numbers": "Seat numbers must be provided as a list."}
        )
    if not seat_numbers:
        return []

    normalized = []
    seen = set()
    for raw in seat_numbers:
        if not isinstance(raw, str):
            raise ValidationError(
                {"seat_numbers": "Each seat identifier must be a string."}
            )
        code = raw.strip().upper()
        if not SEAT_CODE_RE.match(code):
            raise ValidationError(
                {"seat_numbers": f"Invalid seat identifier: '{raw}'."}
            )
        if code in seen:
            raise ValidationError(
                {"seat_numbers": f"Duplicate seat selected: {code}."}
            )
        seen.add(code)
        normalized.append(code)

    if len(normalized) != tickets:
        raise ValidationError(
            {
                "seat_numbers": (
                    f"Selected seat count ({len(normalized)}) must match "
                    f"ticket quantity ({tickets})."
                )
            }
        )
    return normalized


def ensure_seats_not_booked(*, event: Event, seat_numbers: list[str]):
    if not seat_numbers:
        return
    already_booked = set()
    for seats in Booking.objects.filter(
        event=event, status=BookingStatus.CONFIRMED
    ).values_list("seat_numbers", flat=True):
        if seats:
            already_booked.update(seats)
    conflicts = [seat for seat in seat_numbers if seat in already_booked]
    if conflicts:
        raise BookingConflictError(
            f"Seats already booked: {', '.join(conflicts)}."
        )


@transaction.atomic
def create_direct_booking(*, user, event_id: int, tickets: int, seat_numbers=None):
    validate_ticket_quantity(tickets)
    validated_seats = normalize_and_validate_seat_numbers(seat_numbers, tickets)
    event = Event.objects.select_for_update().get(pk=event_id)

    if event.date_time <= timezone.now():
        raise EventUnavailableError("The event has already started.")
    if tickets > event.seats_available:
        raise InsufficientSeatsError(
            f"Only {event.seats_available} seats are available."
        )
    ensure_seats_not_booked(event=event, seat_numbers=validated_seats)

    total_price = (event.ticket_price * Decimal(tickets)).quantize(Decimal("0.01"))
    booking = Booking.objects.create(
        user=user,
        event=event,
        tickets=tickets,
        seat_numbers=validated_seats,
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
