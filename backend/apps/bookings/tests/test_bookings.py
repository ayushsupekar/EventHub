from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.events.models import Event

pytestmark = pytest.mark.django_db


BOOK_URL_TEMPLATE = "/api/events/{event_id}/book"
ADD_SEATS_URL_TEMPLATE = "/api/events/{event_id}/add-seats"
MY_BOOKINGS_URL = "/api/bookings/me"
CANCEL_URL_TEMPLATE = "/api/bookings/{booking_id}/cancel"


def create_user(username="customer"):
    return get_user_model().objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password="ExampleStrongPassword123!",
    )


def create_admin():
    return get_user_model().objects.create_user(
        username="admin",
        email="admin@example.com",
        password="ExampleStrongPassword123!",
        is_staff=True,
    )


def create_event(**overrides):
    values = {
        "event_code": "EVT-BOOK-001",
        "name": "Booking Test Event",
        "venue": "Bengaluru",
        "category": "concert",
        "date_time": timezone.now() + timedelta(days=30),
        "ticket_price": "499.00",
        "seats_available": 10,
    }
    values.update(overrides)
    return Event.objects.create(**values)


def test_booking_requires_authentication(api_client):
    event = create_event()

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id), {"tickets": 2}, format="json"
    )

    assert response.status_code == 401


@pytest.mark.parametrize("tickets", [0, -1, 1.5, True, "2", None])
def test_booking_rejects_invalid_ticket_quantity(api_client, tickets):
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": tickets},
        format="json",
    )

    assert response.status_code == 400
    event.refresh_from_db()
    assert event.seats_available == 10


def test_successful_booking_calculates_total_and_deducts_inventory(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 2},
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert body["total_price"] == "998.00"
    assert body["status"] == "CONFIRMED"
    event.refresh_from_db()
    assert event.seats_available == 8


def test_booking_rejects_insufficient_seats(api_client):
    event = create_event(seats_available=3)
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 4},
        format="json",
    )

    assert response.status_code == 409
    event.refresh_from_db()
    assert event.seats_available == 3


def test_booking_rejects_started_event(api_client):
    event = create_event(date_time=timezone.now() - timedelta(minutes=5))
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )

    assert response.status_code == 409
    event.refresh_from_db()
    assert event.seats_available == 10


def test_booking_supports_large_ticket_counts_and_stores_price_snapshot(api_client):
    from rest_framework.exceptions import ValidationError

    from apps.bookings.models import Booking
    from apps.bookings.services import create_direct_booking

    user = create_user()
    event = create_event(ticket_price="250.00", seats_available=40000)

    with pytest.raises(ValidationError):
        create_direct_booking(user=user, event_id=event.id, tickets=0)

    api_client.force_authenticate(user=user)
    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 35000},
        format="json",
    )

    assert response.status_code == 201
    booking = Booking.objects.get(pk=response.json()["id"])
    assert booking.user_id == user.id
    assert booking.event_id == event.id
    assert booking.tickets == 35000
    assert str(booking.total_price) == "8750000.00"
    assert booking.booked_at is not None
    assert booking.status == "CONFIRMED"

    event.refresh_from_db()
    assert event.seats_available == 5000

    event.ticket_price = "999.00"
    event.save(update_fields=["ticket_price"])
    booking.refresh_from_db()
    assert str(booking.total_price) == "8750000.00"


def test_admin_cannot_cancel_another_users_booking(api_client):
    owner = create_user("owner-admin-check")
    admin = create_admin()
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=owner)
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 2},
        format="json",
    )

    api_client.force_authenticate(user=admin)
    response = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=created.json()["id"]),
        {},
        format="json",
    )

    assert response.status_code == 403
    event.refresh_from_db()
    assert event.seats_available == 8


def test_my_bookings_is_user_scoped(api_client):
    first_user = create_user("first")
    second_user = create_user("second")
    event = create_event()

    api_client.force_authenticate(user=first_user)
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )
    api_client.force_authenticate(user=second_user)
    response = api_client.get(MY_BOOKINGS_URL)

    assert created.status_code == 201
    assert response.status_code == 200
    assert response.json()["results"] == []


def test_successful_cancellation_restores_seats(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 3},
        format="json",
    )

    response = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=created.json()["id"]),
        {},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["status"] == "CANCELLED"
    event.refresh_from_db()
    assert event.seats_available == 10


def test_booking_owner_only_can_cancel(api_client):
    owner = create_user("owner")
    other = create_user("other")
    event = create_event()
    api_client.force_authenticate(user=owner)
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )

    api_client.force_authenticate(user=other)
    response = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=created.json()["id"]),
        {},
        format="json",
    )

    assert response.status_code == 403


def test_cancellation_is_rejected_at_event_start(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )
    event.date_time = timezone.now()
    event.save(update_fields=["date_time"])

    response = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=created.json()["id"]),
        {},
        format="json",
    )

    assert response.status_code == 409


def test_double_cancellation_is_rejected(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())
    created = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )
    booking_id = created.json()["id"]

    first = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=booking_id), {}, format="json"
    )
    second = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=booking_id), {}, format="json"
    )

    assert first.status_code == 200
    assert second.status_code == 409


def test_admin_can_add_seats(api_client):
    event = create_event(seats_available=5)
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=event.id),
        {"seats": 50},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 55


def test_regular_user_cannot_add_seats(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=event.id),
        {"seats": 50},
        format="json",
    )

    assert response.status_code == 403


@pytest.mark.parametrize("seats", [0, -1, 1.5, True, "50", None])
def test_add_seats_rejects_invalid_quantity(api_client, seats):
    event = create_event()
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=event.id),
        {"seats": seats},
        format="json",
    )

    assert response.status_code == 400
    event.refresh_from_db()
    assert event.seats_available == 10


def test_add_seats_requires_authentication(api_client):
    event = create_event()

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=event.id),
        {"seats": 10},
        format="json",
    )

    assert response.status_code == 401


def test_add_seats_returns_404_for_unknown_event(api_client):
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=999999),
        {"seats": 10},
        format="json",
    )

    assert response.status_code == 404


def test_add_seats_rejects_overflow_without_changing_seats(api_client):
    from rest_framework.exceptions import ValidationError

    from apps.bookings.services import add_event_seats

    event = create_event(seats_available=2_147_483_640)
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(
        ADD_SEATS_URL_TEMPLATE.format(event_id=event.id),
        {"seats": 20},
        format="json",
    )

    assert response.status_code == 400
    event.refresh_from_db()
    assert event.seats_available == 2_147_483_640

    with pytest.raises(ValidationError):
        add_event_seats(event_id=event.id, seats=0)


def test_booking_with_seat_numbers_tracks_and_releases_on_cancel(api_client):
    first_user = create_user("seat-user-1")
    second_user = create_user("seat-user-2")
    event = create_event(seats_available=10)

    detail_before = api_client.get(f"/api/events/{event.id}")
    assert detail_before.status_code == 200
    assert detail_before.json()["booked_seats"] == []

    api_client.force_authenticate(user=first_user)
    booked = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 2, "seat_numbers": ["a1", "a2"]},
        format="json",
    )
    assert booked.status_code == 201
    assert booked.json()["seat_numbers"] == ["A1", "A2"]

    detail_after = api_client.get(f"/api/events/{event.id}")
    assert detail_after.json()["booked_seats"] == ["A1", "A2"]

    api_client.force_authenticate(user=second_user)
    conflict = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 2, "seat_numbers": ["A2", "A3"]},
        format="json",
    )
    assert conflict.status_code == 409
    assert "A2" in conflict.json()["error"]["message"]
    event.refresh_from_db()
    assert event.seats_available == 8

    api_client.force_authenticate(user=first_user)
    cancelled = api_client.post(
        CANCEL_URL_TEMPLATE.format(booking_id=booked.json()["id"]),
        {},
        format="json",
    )
    assert cancelled.status_code == 200

    detail_freed = api_client.get(f"/api/events/{event.id}")
    assert detail_freed.json()["booked_seats"] == []

    api_client.force_authenticate(user=second_user)
    rebooked = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 2, "seat_numbers": ["A1", "A2"]},
        format="json",
    )
    assert rebooked.status_code == 201


@pytest.mark.parametrize(
    "payload",
    [
        {"tickets": 2, "seat_numbers": ["A1"]},
        {"tickets": 2, "seat_numbers": ["A1", "A1"]},
        {"tickets": 1, "seat_numbers": ["INVALID!"]},
    ],
)
def test_booking_rejects_invalid_seat_numbers(api_client, payload):
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=create_user("seat-invalid"))

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        payload,
        format="json",
    )

    assert response.status_code == 400
    event.refresh_from_db()
    assert event.seats_available == 10
