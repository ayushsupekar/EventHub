from django.utils import timezone

from .models import Event


def upcoming_events():
    return Event.objects.filter(date_time__gt=timezone.now()).order_by(
        "date_time", "id"
    )


def all_events():
    return Event.objects.all().order_by("date_time", "id")
