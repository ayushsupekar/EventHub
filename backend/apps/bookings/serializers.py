from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers

from .models import Booking

MAX_POSITIVE_INT = 2_147_483_647


def validate_whole_number(raw_value, *, field_name: str, label: str):
    if isinstance(raw_value, (str, bool)) or not isinstance(raw_value, int):
        raise serializers.ValidationError(
            {field_name: f"{label} must be a whole number."}
        )


class TicketQuantitySerializer(serializers.Serializer):
    tickets = serializers.IntegerField(min_value=1, max_value=MAX_POSITIVE_INT)
    seat_numbers = serializers.ListField(
        child=serializers.CharField(max_length=10),
        required=False,
        default=list,
    )

    def validate(self, attrs):
        validate_whole_number(
            self.initial_data.get("tickets"),
            field_name="tickets",
            label="Ticket quantity",
        )
        return attrs


class AddSeatsSerializer(serializers.Serializer):
    seats = serializers.IntegerField(min_value=1, max_value=MAX_POSITIVE_INT)

    def validate(self, attrs):
        validate_whole_number(
            self.initial_data.get("seats"),
            field_name="seats",
            label="Seat quantity",
        )
        return attrs


class BookingSerializer(serializers.ModelSerializer):
    event_id = serializers.IntegerField(source="event.id", read_only=True)
    event_name = serializers.CharField(source="event.name", read_only=True)
    event_category = serializers.CharField(source="event.category", read_only=True)
    event_venue = serializers.CharField(source="event.venue", read_only=True)
    event_city = serializers.CharField(source="event.city", read_only=True)
    event_date_time = serializers.DateTimeField(
        source="event.date_time", read_only=True
    )
    event_poster_url = serializers.URLField(source="event.poster_url", read_only=True)
    payment_status = serializers.SerializerMethodField()

    def get_payment_status(self, obj):
        try:
            return obj.payment.payment_status
        except ObjectDoesNotExist:
            return None

    class Meta:
        model = Booking
        fields = (
            "id",
            "event_id",
            "event_name",
            "event_category",
            "event_venue",
            "event_city",
            "event_date_time",
            "event_poster_url",
            "payment_status",
            "tickets",
            "seat_numbers",
            "total_price",
            "booked_at",
            "status",
            "cancelled_at",
        )
