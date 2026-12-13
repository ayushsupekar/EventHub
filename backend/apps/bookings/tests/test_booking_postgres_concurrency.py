from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

import pytest
from django.contrib.auth import get_user_model
from django.db import close_old_connections
from django.utils import timezone

from apps.bookings.services import (
    add_event_seats,
    cancel_booking,
    create_direct_booking,
)
from apps.events.models import Event

pytestmark = pytest.mark.django_db(transaction=True)


def create_user(username):
    return get_user_model().objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password="ExampleStrongPassword123!",
    )


def create_event(seats=5):
    return Event.objects.create(
        event_code="EVT-PG-CONCURRENCY",
        name="PostgreSQL Concurrency Event",
        venue="Bengaluru",
        category="concert",
        date_time=timezone.now() + timedelta(days=30),
        ticket_price="499.00",
        seats_available=seats,
    )


def test_concurrent_bookings_cannot_oversell():
    event = create_event(seats=5)
    first = create_user("postgres-first")
    second = create_user("postgres-second")
    barrier = Barrier(3)

    def book(user):
        close_old_connections()
        barrier.wait()
        try:
            booking = create_direct_booking(user=user, event_id=event.id, tickets=4)
            return ("success", booking.id)
        except Exception as exc:
            return ("failure", exc.__class__.__name__)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(book, first), executor.submit(book, second)]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert sum(outcome[0] == "success" for outcome in outcomes) == 1
    assert event.seats_available == 1


def test_concurrent_cancellation_does_not_restore_seats_twice():
    event = create_event(seats=5)
    user = create_user("postgres-cancel")
    booking = create_direct_booking(user=user, event_id=event.id, tickets=2)
    barrier = Barrier(3)

    def cancel():
        close_old_connections()
        barrier.wait()
        try:
            cancelled = cancel_booking(user=user, booking_id=booking.id)
            return ("success", cancelled.status)
        except Exception as exc:
            return ("failure", exc.__class__.__name__)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(cancel), executor.submit(cancel)]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert sum(outcome[0] == "success" for outcome in outcomes) == 1
    assert event.seats_available == 5


def test_concurrent_add_seats_preserves_exact_inventory():
    event = create_event(seats=10)
    barrier = Barrier(3)

    def restock(seats):
        close_old_connections()
        barrier.wait()
        try:
            updated = add_event_seats(event_id=event.id, seats=seats)
            return ("success", updated.seats_available)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(restock, 15), executor.submit(restock, 25)]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert all(outcome[0] == "success" for outcome in outcomes)
    assert event.seats_available == 50


def test_concurrent_bookings_for_same_seat_cannot_double_book():
    event = create_event(seats=10)
    first = create_user("pg-seat-first")
    second = create_user("pg-seat-second")
    barrier = Barrier(3)

    def book_seat(user):
        close_old_connections()
        barrier.wait()
        try:
            booking = create_direct_booking(
                user=user,
                event_id=event.id,
                tickets=1,
                seat_numbers=["A1"],
            )
            return ("success", booking.id)
        except Exception as exc:
            return ("failure", exc.__class__.__name__)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [
            executor.submit(book_seat, first),
            executor.submit(book_seat, second),
        ]
        barrier.wait()
        outcomes = [future.result(timeout=30) for future in futures]

    event.refresh_from_db()
    assert sum(outcome[0] == "success" for outcome in outcomes) == 1
    assert sum(outcome[1] == "BookingConflictError" for outcome in outcomes) == 1
    assert event.seats_available == 9
