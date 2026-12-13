from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

import pytest
from django.contrib.auth import get_user_model
from django.db import close_old_connections
from django.utils import timezone

from apps.bookings.models import Booking
from apps.events.models import Event
from apps.payments.models import Payment
from apps.payments.services import checkout

pytestmark = pytest.mark.django_db(transaction=True)


def create_user(username):
    return get_user_model().objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password="ExampleStrongPassword123!",
    )


def create_event(event_code="EVT-PG-PAYMENT-CONCURRENCY", seats=5):
    return Event.objects.create(
        event_code=event_code,
        name="PostgreSQL Payment Concurrency Event",
        venue="Mumbai",
        category="concert",
        date_time=timezone.now() + timedelta(days=30),
        ticket_price="499.00",
        seats_available=seats,
    )


def test_concurrent_duplicate_checkout_returns_one_result():
    event = create_event(seats=5)
    user = create_user("postgres-payment-duplicate")
    barrier = Barrier(3)

    def pay():
        close_old_connections()
        barrier.wait()
        try:
            payment, reused = checkout(
                user=user,
                idempotency_key="postgres-idempotency-key",
                event_id=event.id,
                tickets=2,
                payment_method="UPI",
                simulation_result="SUCCESS",
            )
            return ("success", str(payment.transaction_id), reused)
        except Exception as exc:
            return ("failure", exc.__class__.__name__, False)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(pay), executor.submit(pay)]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert all(outcome[0] == "success" for outcome in outcomes)
    assert sorted(outcome[2] for outcome in outcomes) == [False, True]
    transaction_ids = {outcome[1] for outcome in outcomes}
    assert len(transaction_ids) == 1
    assert Booking.objects.filter(user=user, event=event).count() == 1
    assert Payment.objects.filter(user=user, event=event).count() == 1
    assert event.seats_available == 3


def test_concurrent_checkout_requests_cannot_oversell():
    event = create_event(event_code="EVT-PG-PAY-OVERSELL", seats=5)
    first = create_user("pg-pay-buyer-1")
    second = create_user("pg-pay-buyer-2")
    barrier = Barrier(3)

    def buy(user, key):
        close_old_connections()
        barrier.wait()
        try:
            payment, _ = checkout(
                user=user,
                idempotency_key=key,
                event_id=event.id,
                tickets=4,
                payment_method="CREDIT_CARD",
                simulation_result="SUCCESS",
            )
            return ("success", str(payment.transaction_id))
        except Exception as exc:
            return ("failure", exc.__class__.__name__)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [
            executor.submit(buy, first, "key-buyer-1"),
            executor.submit(buy, second, "key-buyer-2"),
        ]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert sum(outcome[0] == "success" for outcome in outcomes) == 1
    assert sum(outcome[1] == "InsufficientSeatsError" for outcome in outcomes) == 1
    assert Booking.objects.filter(event=event).count() == 1
    assert event.seats_available == 1
