from pathlib import Path

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.events.models import Artist, Event

pytestmark = pytest.mark.django_db


def test_seed_events_is_idempotent_and_creates_categories():
    call_command("seed_events")
    first_count = Event.objects.count()

    call_command("seed_events")

    assert Event.objects.count() == first_count
    assert first_count >= 8
    assert Event.objects.filter(seats_available=0).exists()
    assert Event.objects.filter(date_time__lt=timezone.now()).exists()


def test_seed_artists_have_distinct_existing_show_posters_and_no_duplicates():
    call_command("seed_events")
    call_command("seed_artists")

    public_dir = Path(__file__).resolve().parents[4] / "frontend" / "public"
    artists = Artist.objects.prefetch_related("events").all()
    assert artists.count() == 10

    for artist in artists:
        events = list(artist.events.all())
        assert len(events) >= 5
        seen_slots = set()
        for event in events:
            assert event.poster_url
            assert event.poster_url != artist.profile_image
            assert event.description
            if event.poster_url.startswith("/images/"):
                asset_path = public_dir / event.poster_url.lstrip("/")
                assert asset_path.is_file(), f"Missing poster file: {asset_path}"
            slot_key = (event.name.lower(), event.city.lower(), event.venue.lower())
            assert slot_key not in seen_slots
            seen_slots.add(slot_key)
