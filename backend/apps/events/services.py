from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError

from .models import Event


def _raise_on_duplicate_event_code(exc: IntegrityError):
    if "event_code" in str(exc).lower():
        raise ValidationError(
            {"event_code": "An event with this code already exists."}
        ) from exc
    raise exc


@transaction.atomic
def create_event(*, validated_data):
    try:
        return Event.objects.create(**validated_data)
    except IntegrityError as exc:
        _raise_on_duplicate_event_code(exc)


@transaction.atomic
def update_event(*, event: Event, validated_data):
    for field, value in validated_data.items():
        setattr(event, field, value)
    try:
        event.save()
    except IntegrityError as exc:
        _raise_on_duplicate_event_code(exc)
    return event


@transaction.atomic
def delete_event(*, event: Event):
    event.delete()
