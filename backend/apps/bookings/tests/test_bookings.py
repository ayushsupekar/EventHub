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
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": tickets},
        format="json",
    )

    assert response.status_code == 400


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
    event = create_event(date_time=timezone.now())
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        BOOK_URL_TEMPLATE.format(event_id=event.id),
        {"tickets": 1},
        format="json",
    )

    assert response.status_code == 409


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
