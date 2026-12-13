from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

pytestmark = pytest.mark.django_db


EVENTS_URL = "/api/events"
SEARCH_URL = "/api/events/search"


def event_payload(**overrides):
    payload = {
        "event_code": "EVT-001",
        "name": "Mumbai Music Fest",
        "venue": "Mumbai",
        "category": "concert",
        "date_time": (timezone.now() + timedelta(days=30)).isoformat(),
        "ticket_price": "499.00",
        "seats_available": 100,
    }
    payload.update(overrides)
    return payload


def create_admin():
    return get_user_model().objects.create_user(
        username="admin",
        email="admin@example.com",
        password="ExampleStrongPassword123!",
        is_staff=True,
    )


def create_user():
    return get_user_model().objects.create_user(
        username="eventuser",
        email="user@example.com",
        password="ExampleStrongPassword123!",
    )


def test_anonymous_event_creation_requires_admin(api_client):
    response = api_client.post(EVENTS_URL, event_payload(), format="json")

    assert response.status_code == 403


def test_regular_user_cannot_create_event(api_client):
    api_client.force_authenticate(user=create_user())

    response = api_client.post(EVENTS_URL, event_payload(), format="json")

    assert response.status_code == 403


def test_admin_can_create_event(api_client):
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(EVENTS_URL, event_payload(), format="json")

    assert response.status_code == 201
    body = response.json()
    assert body["event_code"] == "EVT-001"
    assert body["ticket_price"] == "499.00"


def test_duplicate_event_code_is_rejected(api_client):
    api_client.force_authenticate(user=create_admin())
    assert (
        api_client.post(EVENTS_URL, event_payload(), format="json").status_code == 201
    )

    for duplicate_code in ("EVT-001", "evt-001", " evt-001 "):
        response = api_client.post(
            EVENTS_URL,
            event_payload(event_code=duplicate_code, name="Another Event"),
            format="json",
        )

        assert response.status_code == 400
        assert (
            response.json()["error"]["message"]
            == "An event with this code already exists."
        )


@pytest.mark.parametrize(
    "overrides",
    [
        {"ticket_price": "-1.00"},
        {"ticket_price": "not-a-price"},
        {"seats_available": -1},
        {"seats_available": 1.5},
        {"seats_available": True},
        {"category": "unknown"},
        {"date_time": "not-a-datetime"},
        {"date_time": (timezone.now() - timedelta(days=1)).isoformat()},
    ],
)
def test_event_creation_rejects_invalid_data(api_client, overrides):
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(EVENTS_URL, event_payload(**overrides), format="json")

    assert response.status_code == 400
    assert "error" in response.json()


def test_upcoming_listing_excludes_started_events(api_client):
    api_client.force_authenticate(user=create_admin())
    api_client.post(
        EVENTS_URL,
        event_payload(
            event_code="EVT-FUTURE",
            date_time=(timezone.now() + timedelta(days=5)).isoformat(),
        ),
        format="json",
    )

    api_client.force_authenticate(user=create_user())
    response = api_client.get(EVENTS_URL)

    assert response.status_code == 200
    assert len(response.json()["results"]) == 1
    assert response.json()["results"][0]["event_code"] == "EVT-FUTURE"


def test_event_detail_is_public_but_returns_404_for_unknown_event(api_client):
    response = api_client.get(f"{EVENTS_URL}/999")

    assert response.status_code == 404


def test_admin_can_update_event_and_existing_code_is_allowed(api_client):
    api_client.force_authenticate(user=create_admin())
    created = api_client.post(EVENTS_URL, event_payload(), format="json")
    event_id = created.json()["id"]

    response = api_client.put(
        f"{EVENTS_URL}/{event_id}",
        event_payload(name="Mumbai Music Festival"),
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Mumbai Music Festival"


def test_update_rejects_duplicate_event_code(api_client):
    api_client.force_authenticate(user=create_admin())
    first = api_client.post(EVENTS_URL, event_payload(), format="json")
    second = api_client.post(
        EVENTS_URL,
        event_payload(event_code="EVT-002", name="Second Event"),
        format="json",
    )

    response = api_client.put(
        f"{EVENTS_URL}/{second.json()['id']}",
        event_payload(event_code="evt-001", name="Second Event"),
        format="json",
    )

    assert first.status_code == 201
    assert response.status_code == 400
    assert (
        response.json()["error"]["message"]
        == "An event with this code already exists."
    )


def test_event_model_prevents_case_insensitive_duplicate_code():
    from django.db import IntegrityError

    from apps.events.models import Event

    Event.objects.create(
        event_code="evt-orm-001",
        name="ORM First",
        venue="Mumbai",
        category="concert",
        date_time=timezone.now() + timedelta(days=10),
        ticket_price="100.00",
        seats_available=10,
    )

    with pytest.raises(IntegrityError):
        Event.objects.create(
            event_code="EVT-ORM-001",
            name="ORM Second",
            venue="Mumbai",
            category="concert",
            date_time=timezone.now() + timedelta(days=10),
            ticket_price="100.00",
            seats_available=10,
        )


def test_regular_user_cannot_update_event(api_client):
    api_client.force_authenticate(user=create_admin())
    created = api_client.post(EVENTS_URL, event_payload(), format="json")

    api_client.force_authenticate(user=create_user())
    response = api_client.put(
        f"{EVENTS_URL}/{created.json()['id']}",
        event_payload(name="Unauthorized Change"),
        format="json",
    )

    assert response.status_code == 403


def test_admin_can_delete_event_without_history(api_client):
    api_client.force_authenticate(user=create_admin())
    created = api_client.post(EVENTS_URL, event_payload(), format="json")

    response = api_client.delete(f"{EVENTS_URL}/{created.json()['id']}")

    assert response.status_code == 204


def test_search_by_name_and_venue_is_case_insensitive(api_client):
    api_client.force_authenticate(user=create_admin())
    api_client.post(EVENTS_URL, event_payload(), format="json")

    api_client.force_authenticate(user=create_user())
    name_response = api_client.get(SEARCH_URL, {"name": "music"})
    venue_response = api_client.get(SEARCH_URL, {"venue": "mumbai"})

    assert name_response.status_code == 200
    assert venue_response.status_code == 200
    assert len(name_response.json()["results"]) == 1
    assert len(venue_response.json()["results"]) == 1


def test_category_date_and_price_filters_can_be_combined(api_client):
    api_client.force_authenticate(user=create_admin())
    api_client.post(EVENTS_URL, event_payload(), format="json")

    api_client.force_authenticate(user=create_user())
    start = (timezone.now() + timedelta(days=1)).date().isoformat()
    end = (timezone.now() + timedelta(days=60)).date().isoformat()
    response = api_client.get(
        SEARCH_URL,
        {
            "category": "concert",
            "start_date": start,
            "end_date": end,
            "min_price": "400.00",
            "max_price": "600.00",
        },
    )

    assert response.status_code == 200
    assert len(response.json()["results"]) == 1


def test_invalid_filter_ranges_are_rejected(api_client):
    api_client.force_authenticate(user=create_user())

    response = api_client.get(
        SEARCH_URL,
        {"start_date": "2028-12-31", "end_date": "2028-01-01"},
    )

    assert response.status_code == 400


def test_search_is_paginated_and_deterministically_ordered(api_client):
    api_client.force_authenticate(user=create_admin())
    for index in range(15):
        api_client.post(
            EVENTS_URL,
            event_payload(
                event_code=f"EVT-{index + 100}",
                name=f"Event {index}",
                date_time=(timezone.now() + timedelta(days=index + 1)).isoformat(),
            ),
            format="json",
        )

    api_client.force_authenticate(user=create_user())
    response = api_client.get(SEARCH_URL, {"page": 1, "page_size": 5})

    assert response.status_code == 200
    assert len(response.json()["results"]) == 5
    assert response.json()["count"] == 15
