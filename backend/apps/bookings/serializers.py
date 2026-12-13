from rest_framework import serializers

from .models import Booking


class TicketQuantitySerializer(serializers.Serializer):
    tickets = serializers.IntegerField(min_value=1)

    def validate(self, attrs):
        raw_value = self.initial_data.get("tickets")
        if isinstance(raw_value, (str, bool)) or not isinstance(raw_value, int):
            raise serializers.ValidationError(
                {"tickets": "Ticket quantity must be a whole number."}
            )
        return attrs

    def validate_tickets(self, value):
        if isinstance(value, bool):
            raise serializers.ValidationError("Ticket quantity must be a whole number.")
        return value


class AddSeatsSerializer(serializers.Serializer):
    seats = serializers.IntegerField(min_value=1)

    def validate(self, attrs):
        raw_value = self.initial_data.get("seats")
        if isinstance(raw_value, (str, bool)) or not isinstance(raw_value, int):
            raise serializers.ValidationError(
                {"seats": "Seat quantity must be a whole number."}
            )
        return attrs

    def validate_seats(self, value):
        if isinstance(value, bool):
            raise serializers.ValidationError("Seat quantity must be a whole number.")
        return value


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
        except Exception:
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
            "total_price",
            "booked_at",
            "status",
            "cancelled_at",
        )
