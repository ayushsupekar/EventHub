import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.events.models import Event

pytestmark = pytest.mark.django_db


def test_seed_events_is_idempotent_and_creates_categories():
    call_command("seed_events")
    first_count = Event.objects.count()

    call_command("seed_events")

    assert Event.objects.count() == first_count
    assert first_count >= 8
    assert Event.objects.filter(seats_available=0).exists()
    assert Event.objects.filter(date_time__lt=timezone.now()).exists()
