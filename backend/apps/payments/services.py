import hashlib
import json
from decimal import Decimal

from django.db import IntegrityError, transaction
from django.db.models import F
from django.utils import timezone

from apps.bookings.exceptions import EventUnavailableError, InsufficientSeatsError
from apps.bookings.models import Booking, BookingStatus
from apps.bookings.services import (
    ensure_seats_not_booked,
    normalize_and_validate_seat_numbers,
    validate_ticket_quantity,
)
from apps.events.models import Event

from .exceptions import IdempotencyConflictError
from .gateways import MockPaymentGateway
from .models import Payment, PaymentStatus


def build_request_fingerprint(
    *, event_id, tickets, seat_numbers, payment_method, simulation_result
):
    payload = {
        "event_id": event_id,
        "tickets": tickets,
        "seat_numbers": sorted(seat_numbers),
        "payment_method": payment_method,
        "simulation_result": simulation_result,
    }
    serialized = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


@transaction.atomic
def checkout(
    *,
    user,
    idempotency_key,
    event_id,
    tickets,
    payment_method,
    simulation_result,
    seat_numbers=None,
):
    validate_ticket_quantity(tickets)
    validated_seats = normalize_and_validate_seat_numbers(seat_numbers, tickets)
    fingerprint = build_request_fingerprint(
        event_id=event_id,
        tickets=tickets,
        seat_numbers=validated_seats,
        payment_method=payment_method,
        simulation_result=simulation_result,
    )

    existing = (
        Payment.objects.select_for_update()
        .filter(
            user=user,
            idempotency_key=idempotency_key,
        )
        .first()
    )
    if existing:
        if existing.request_fingerprint != fingerprint:
            raise IdempotencyConflictError()
        return existing, True

    try:
        with transaction.atomic():
            event = Event.objects.select_for_update().get(pk=event_id)
            if event.date_time <= timezone.now():
                raise EventUnavailableError("The event has already started.")
            if tickets > event.seats_available:
                raise InsufficientSeatsError(
                    f"Only {event.seats_available} seats are available."
                )
            ensure_seats_not_booked(event=event, seat_numbers=validated_seats)

            amount = (event.ticket_price * Decimal(tickets)).quantize(Decimal("0.01"))
            gateway = MockPaymentGateway()
            result = gateway.process(
                amount=amount,
                method=payment_method,
                simulation_result=simulation_result,
            )

            if result.status == "FAILED":
                payment = Payment.objects.create(
                    user=user,
                    event=event,
                    transaction_id=result.transaction_id,
                    idempotency_key=idempotency_key,
                    request_fingerprint=fingerprint,
                    amount=amount,
                    currency="INR",
                    payment_method=payment_method,
                    payment_status=PaymentStatus.FAILED,
                )
                return payment, False

            booking = Booking.objects.create(
                user=user,
                event=event,
                tickets=tickets,
                seat_numbers=validated_seats,
                total_price=amount,
                status=BookingStatus.CONFIRMED,
            )
            payment = Payment.objects.create(
                user=user,
                event=event,
                booking=booking,
                transaction_id=result.transaction_id,
                idempotency_key=idempotency_key,
                request_fingerprint=fingerprint,
                amount=amount,
                currency="INR",
                payment_method=payment_method,
                payment_status=PaymentStatus.SUCCESS,
            )
            Event.objects.filter(pk=event.pk).update(
                seats_available=F("seats_available") - tickets
            )
            return payment, False
    except IntegrityError as exc:
        existing = (
            Payment.objects.select_for_update()
            .filter(user=user, idempotency_key=idempotency_key)
            .first()
        )
        if existing:
            if existing.request_fingerprint != fingerprint:
                raise IdempotencyConflictError() from exc
            return existing, True
        raise
