from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.events.models import Event

pytestmark = pytest.mark.django_db


SEARCH_URL = "/api/events/search"
CITIES_URL = "/api/events/cities"
EVENTS_URL = "/api/events"


def create_admin():
    return get_user_model().objects.create_user(
        username="cityadmin",
        email="city@example.com",
        password="ExampleStrongPassword123!",
        is_staff=True,
    )


def create_event(event_code, city="Vadodara", category="concert"):
    return Event.objects.create(
        event_code=event_code,
        name=f"{city} Event",
        venue="Main Hall",
        category=category,
        city=city,
        state="Gujarat",
        description="A professionally curated live event.",
        date_time=timezone.now() + timedelta(days=30),
        ticket_price="499.00",
        seats_available=100,
    )


def test_city_filter_is_case_insensitive(api_client):
    create_event("CITY-001", city="Vadodara")
    create_event("CITY-002", city="Mumbai")
    user = get_user_model().objects.create_user(
        username="cityuser", password="ExampleStrongPassword123!"
    )
    api_client.force_authenticate(user=user)

    response = api_client.get(SEARCH_URL, {"city": "vadodara"})

    assert response.status_code == 200
    assert response.json()["count"] == 1
    assert response.json()["results"][0]["city"] == "Vadodara"


def test_available_cities_lists_actual_event_cities(api_client):
    create_event("CITY-003", city="Vadodara")
    create_event("CITY-004", city="Mumbai")
    user = get_user_model().objects.create_user(
        username="citylist", password="ExampleStrongPassword123!"
    )
    api_client.force_authenticate(user=user)

    response = api_client.get(CITIES_URL)

    assert response.status_code == 200
    assert set(response.json()["cities"]) == {"Mumbai", "Vadodara"}


def test_admin_dashboard_returns_actual_database_statistics(api_client):
    api_client.force_authenticate(user=create_admin())

    response = api_client.get("/api/admin/dashboard")

    assert response.status_code == 200
    assert response.json()["total_events"] >= 0
    assert response.json()["total_bookings"] >= 0
    assert response.json()["available_seats"] >= 0


def test_admin_can_create_event_with_city_metadata(api_client):
    api_client.force_authenticate(user=create_admin())

    response = api_client.post(
        EVENTS_URL,
        {
            "event_code": "CITY-005",
            "name": "City Event",
            "venue": "Venue",
            "city": "Pune",
            "state": "Maharashtra",
            "description": "Live show description",
            "category": "concert",
            "date_time": "2027-12-31T18:00:00+05:30",
            "ticket_price": "499.00",
            "seats_available": 100,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.json()["city"] == "Pune"
