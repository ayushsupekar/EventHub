from django.db import transaction

from .models import Event


@transaction.atomic
def create_event(*, validated_data):
    return Event.objects.create(**validated_data)


@transaction.atomic
def update_event(*, event: Event, validated_data):
    for field, value in validated_data.items():
        setattr(event, field, value)
    event.save()
    return event


@transaction.atomic
def delete_event(*, event: Event):
    event.delete()
