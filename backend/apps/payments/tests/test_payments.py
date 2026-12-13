from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.test import override_settings
from django.utils import timezone

from apps.events.models import Event

pytestmark = pytest.mark.django_db


CHECKOUT_URL = "/api/payments/checkout"
MY_PAYMENTS_URL = "/api/payments/me"


def create_user(username="customer"):
    return get_user_model().objects.create_user(
        username=username,
        email=f"{username}@example.com",
        password="ExampleStrongPassword123!",
    )


def create_event(**overrides):
    values = {
        "event_code": "EVT-PAY-001",
        "name": "Payment Test Event",
        "venue": "Mumbai",
        "category": "concert",
        "date_time": timezone.now() + timedelta(days=30),
        "ticket_price": "499.00",
        "seats_available": 10,
    }
    values.update(overrides)
    return Event.objects.create(**values)


def checkout_payload(event, **overrides):
    payload = {
        "event_id": event.id,
        "tickets": 2,
        "payment_method": "UPI",
        "simulation_result": "SUCCESS",
    }
    payload.update(overrides)
    return payload


@override_settings(PAYMENT_ENABLED=True)
def test_successful_mock_checkout_creates_booking_and_payment(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="checkout-success-001",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["payment_status"] == "SUCCESS"
    assert body["amount"] == "998.00"
    assert body["booking"]["tickets"] == 2
    event.refresh_from_db()
    assert event.seats_available == 8


@override_settings(PAYMENT_ENABLED=True)
def test_failed_mock_checkout_persists_payment_without_booking(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, simulation_result="FAILED"),
        format="json",
        HTTP_IDEMPOTENCY_KEY="checkout-failed-001",
    )

    assert response.status_code == 402
    assert response.json()["error"]["code"] == "PAYMENT_FAILED"
    event.refresh_from_db()
    assert event.seats_available == 10


@override_settings(PAYMENT_ENABLED=True)
def test_identical_checkout_request_is_idempotent(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())
    payload = checkout_payload(event)

    first = api_client.post(
        CHECKOUT_URL, payload, format="json", HTTP_IDEMPOTENCY_KEY="idem-001"
    )
    second = api_client.post(
        CHECKOUT_URL, payload, format="json", HTTP_IDEMPOTENCY_KEY="idem-001"
    )

    assert first.status_code == 201
    assert second.status_code == 200
    assert first.json()["transaction_id"] == second.json()["transaction_id"]


@override_settings(PAYMENT_ENABLED=True)
def test_reusing_idempotency_key_with_different_data_is_rejected(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    first = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-002",
    )
    second = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=3),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-002",
    )

    assert first.status_code == 201
    assert second.status_code == 409


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_requires_idempotency_key(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(CHECKOUT_URL, checkout_payload(event), format="json")

    assert response.status_code == 400


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_rejects_insufficient_seats(api_client):
    event = create_event(seats_available=1)
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-insufficient",
    )

    assert response.status_code == 409


@override_settings(PAYMENT_ENABLED=True)
def test_payment_history_is_user_scoped(api_client):
    first = create_user("first")
    second = create_user("second")
    event = create_event()

    api_client.force_authenticate(user=first)
    api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-history",
    )
    api_client.force_authenticate(user=second)

    response = api_client.get(MY_PAYMENTS_URL)

    assert response.status_code == 200
    assert response.json()["results"] == []


@override_settings(PAYMENT_ENABLED=True)
def test_paid_booking_cancellation_marks_payment_refunded(api_client):
    event = create_event()
    user = create_user()
    api_client.force_authenticate(user=user)

    checkout_response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-refund-001",
    )
    booking_id = checkout_response.json()["booking"]["id"]

    cancellation_response = api_client.post(
        f"/api/bookings/{booking_id}/cancel",
        {},
        format="json",
    )

    assert cancellation_response.status_code == 200
    from apps.payments.models import Payment

    payment = Payment.objects.get(idempotency_key="idem-refund-001", user=user)
    assert payment.payment_status == "REFUNDED"
    assert payment.refunded_at is not None


@override_settings(PAYMENT_ENABLED=True)
def test_direct_booking_is_rejected_when_payment_mode_enabled(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        f"/api/events/{event.id}/book",
        {"tickets": 1},
        format="json",
    )

    assert response.status_code == 400


def test_payment_mode_configuration_is_public(api_client):
    response = api_client.get("/api/config/payment-mode")

    assert response.status_code == 200
    assert response.json()["payment_enabled"] is False
    assert response.json()["payment_provider"] == "mock"


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_rejects_past_event_without_changing_seats(api_client):
    event = create_event(
        date_time=timezone.now() - timedelta(minutes=5),
        seats_available=10,
    )
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-past-event",
    )

    assert response.status_code == 409
    event.refresh_from_db()
    assert event.seats_available == 10


@override_settings(PAYMENT_ENABLED=True)
@pytest.mark.parametrize("tickets", [0, -1, 1.5, True, "2", None])
def test_checkout_rejects_invalid_ticket_quantity(api_client, tickets):
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=create_user())

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=tickets),
        format="json",
        HTTP_IDEMPOTENCY_KEY=f"idem-invalid-{tickets}",
    )

    assert response.status_code == 400
    event.refresh_from_db()
    assert event.seats_available == 10
