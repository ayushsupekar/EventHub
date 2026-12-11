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

    class Meta:
        model = Booking
        fields = (
            "id",
            "event_id",
            "event_name",
            "tickets",
            "total_price",
            "booked_at",
            "status",
            "cancelled_at",
        )
