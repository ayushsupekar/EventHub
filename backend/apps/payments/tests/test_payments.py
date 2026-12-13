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


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_persists_seat_numbers_and_rejects_already_booked_seats(api_client):
    first_user = create_user("pay-seat-1")
    second_user = create_user("pay-seat-2")
    event = create_event(seats_available=10)

    api_client.force_authenticate(user=first_user)
    failed = api_client.post(
        CHECKOUT_URL,
        checkout_payload(
            event,
            tickets=2,
            seat_numbers=["P7", "P8"],
            simulation_result="FAILED",
        ),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-seat-fail",
    )
    assert failed.status_code == 402
    assert api_client.get(f"/api/events/{event.id}").json()["booked_seats"] == []

    succeeded = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2, seat_numbers=["P5", "P6"]),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-seat-ok",
    )
    assert succeeded.status_code == 201
    assert succeeded.json()["booking"]["seat_numbers"] == ["P5", "P6"]
    assert api_client.get(f"/api/events/{event.id}").json()["booked_seats"] == [
        "P5",
        "P6",
    ]

    api_client.force_authenticate(user=second_user)
    conflict = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=1, seat_numbers=["P6"]),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-seat-conflict",
    )
    assert conflict.status_code == 409


@override_settings(PAYMENT_ENABLED=True)
def test_failed_payment_can_be_retried_with_new_idempotency_key(api_client):
    user = create_user("retry-user")
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=user)

    failed = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2, simulation_result="FAILED"),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-retry-1",
    )
    assert failed.status_code == 402
    event.refresh_from_db()
    assert event.seats_available == 10
    assert api_client.get("/api/bookings/me").json()["results"] == []

    retried = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2, simulation_result="SUCCESS"),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-retry-2",
    )
    assert retried.status_code == 201
    event.refresh_from_db()
    assert event.seats_available == 8

    payments = api_client.get(MY_PAYMENTS_URL).json()["results"]
    assert {p["payment_status"] for p in payments} == {"FAILED", "SUCCESS"}
    bookings = api_client.get("/api/bookings/me").json()["results"]
    assert len(bookings) == 1
    assert bookings[0]["status"] == "CONFIRMED"


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_ignores_client_side_price_manipulation(api_client):
    user = create_user("price-tamper")
    event = create_event(ticket_price="750.00", seats_available=10)
    api_client.force_authenticate(user=user)

    response = api_client.post(
        CHECKOUT_URL,
        {
            **checkout_payload(event, tickets=2),
            "amount": "1.00",
            "total_price": "0.01",
            "ticket_price": "0.00",
        },
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-tamper-001",
    )

    assert response.status_code == 201
    assert response.json()["amount"] == "1500.00"
    from apps.bookings.models import Booking

    booking = Booking.objects.get(pk=response.json()["booking"]["id"])
    assert str(booking.total_price) == "1500.00"


@override_settings(PAYMENT_ENABLED=True)
def test_unauthorized_payment_and_cancellation_access(api_client):
    owner = create_user("auth-owner")
    intruder = create_user("auth-intruder")
    event = create_event(seats_available=10)

    assert (
        api_client.post(
            CHECKOUT_URL,
            checkout_payload(event),
            format="json",
            HTTP_IDEMPOTENCY_KEY="idem-anon",
        ).status_code
        == 401
    )
    assert api_client.get(MY_PAYMENTS_URL).status_code == 401

    api_client.force_authenticate(user=owner)
    created = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-owner-pay",
    )
    booking_id = created.json()["booking"]["id"]

    api_client.force_authenticate(user=intruder)
    cancel_attempt = api_client.post(
        f"/api/bookings/{booking_id}/cancel", {}, format="json"
    )
    assert cancel_attempt.status_code == 403

    from apps.payments.models import Payment

    payment = Payment.objects.get(idempotency_key="idem-owner-pay", user=owner)
    assert payment.payment_status == "SUCCESS"
    event.refresh_from_db()
    assert event.seats_available == 8


@override_settings(PAYMENT_ENABLED=True)
def test_cancellation_refunds_original_amount_and_blocks_duplicate_refund(api_client):
    user = create_user("refund-price-user")
    event = create_event(ticket_price="499.00", seats_available=10)
    api_client.force_authenticate(user=user)

    checkout_resp = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-orig-amount",
    )
    assert checkout_resp.status_code == 201
    booking_id = checkout_resp.json()["booking"]["id"]

    # Change current event ticket price after booking
    event.ticket_price = "999.00"
    event.save(update_fields=["ticket_price"])

    first_cancel = api_client.post(
        f"/api/bookings/{booking_id}/cancel", {}, format="json"
    )
    assert first_cancel.status_code == 200
    assert first_cancel.json()["status"] == "CANCELLED"
    assert first_cancel.json()["payment_status"] == "REFUNDED"
    event.refresh_from_db()
    assert event.seats_available == 10

    from apps.payments.models import Payment

    payment = Payment.objects.get(idempotency_key="idem-orig-amount", user=user)
    assert str(payment.amount) == "998.00"
    assert payment.payment_status == "REFUNDED"
    original_refunded_at = payment.refunded_at
    assert original_refunded_at is not None

    # Duplicate cancellation must be rejected without modifying seats or timestamp
    second_cancel = api_client.post(
        f"/api/bookings/{booking_id}/cancel", {}, format="json"
    )
    assert second_cancel.status_code == 409
    event.refresh_from_db()
    assert event.seats_available == 10
    payment.refresh_from_db()
    assert payment.refunded_at == original_refunded_at
    assert str(payment.amount) == "998.00"


@override_settings(PAYMENT_ENABLED=True)
def test_checkout_and_cancellation_roll_back_atomically_on_db_failure(
    api_client, monkeypatch
):
    from django.db import DatabaseError

    from apps.bookings.models import Booking
    from apps.payments.models import Payment

    user = create_user("atomic-fail-user")
    event = create_event(seats_available=10)
    api_client.force_authenticate(user=user)

    # 1. Simulate DB failure during Booking.objects.create inside checkout()
    def fail_booking_create(*args, **kwargs):
        raise DatabaseError("Simulated DB crash during booking creation")

    monkeypatch.setattr(Booking.objects, "create", fail_booking_create)
    with pytest.raises(DatabaseError):
        api_client.post(
            CHECKOUT_URL,
            checkout_payload(event, tickets=2),
            format="json",
            HTTP_IDEMPOTENCY_KEY="idem-db-fail",
        )
    monkeypatch.undo()

    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.filter(user=user).count() == 0
    assert Payment.objects.filter(user=user).count() == 0

    # 2. Create paid booking, then simulate DB failure when marking payment REFUNDED
    ok = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event, tickets=2),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-db-ok",
    )
    booking_id = ok.json()["booking"]["id"]

    def fail_payment_save(self, *args, **kwargs):
        raise DatabaseError("Simulated DB crash during refund update")

    monkeypatch.setattr(Payment, "save", fail_payment_save)
    with pytest.raises(DatabaseError):
        api_client.post(f"/api/bookings/{booking_id}/cancel", {}, format="json")
    monkeypatch.undo()

    booking = Booking.objects.get(pk=booking_id)
    payment = Payment.objects.get(booking=booking)
    event.refresh_from_db()
    assert booking.status == "CONFIRMED"
    assert payment.payment_status == "SUCCESS"
    assert event.seats_available == 8


@override_settings(PAYMENT_ENABLED=False)
def test_checkout_is_rejected_when_payment_mode_disabled(api_client):
    event = create_event()
    api_client.force_authenticate(user=create_user("disabled-mode"))

    response = api_client.post(
        CHECKOUT_URL,
        checkout_payload(event),
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-disabled",
    )

    assert response.status_code == 400


def test_cors_preflight_allows_idempotency_key_header(client):
    response = client.options(
        CHECKOUT_URL,
        HTTP_ORIGIN="http://localhost:4173",
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
        HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,content-type,idempotency-key",
    )

    assert response.status_code == 200
    assert response.headers.get("Access-Control-Allow-Origin") == "http://localhost:4173"
    allowed_headers = {
        h.strip().lower()
        for h in response.headers.get("Access-Control-Allow-Headers", "").split(",")
        if h.strip()
    }
    assert "idempotency-key" in allowed_headers
    assert "authorization" in allowed_headers


@override_settings(PAYMENT_ENABLED=True)
@pytest.mark.parametrize(
    "payment_method",
    ["UPI", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING", "WALLET"],
)
def test_all_payment_methods_support_success_and_failure(api_client, payment_method):
    from apps.bookings.models import Booking
    from apps.payments.models import Payment

    user = create_user(f"method-{payment_method.lower()}")
    event = create_event(event_code=f"EVT-{payment_method}", seats_available=10)
    api_client.force_authenticate(user=user)

    fail_resp = api_client.post(
        CHECKOUT_URL,
        checkout_payload(
            event,
            tickets=2,
            payment_method=payment_method,
            simulation_result="FAILED",
        ),
        format="json",
        HTTP_IDEMPOTENCY_KEY=f"idem-fail-{payment_method}",
    )
    assert fail_resp.status_code == 402
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.filter(user=user).count() == 0

    ok_resp = api_client.post(
        CHECKOUT_URL,
        checkout_payload(
            event,
            tickets=2,
            payment_method=payment_method,
            simulation_result="SUCCESS",
        ),
        format="json",
        HTTP_IDEMPOTENCY_KEY=f"idem-ok-{payment_method}",
    )
    assert ok_resp.status_code == 201
    data = ok_resp.json()
    assert data["payment_status"] == "SUCCESS"
    assert data["payment_method"] == payment_method
    assert data["booking"]["status"] == "CONFIRMED"

    event.refresh_from_db()
    assert event.seats_available == 8
    assert Booking.objects.filter(user=user, status="CONFIRMED").count() == 1
    assert Payment.objects.filter(user=user, payment_method=payment_method).count() == 2
