from decimal import Decimal, InvalidOperation

from django.utils import timezone
from rest_framework import serializers

from .models import Artist, Event, EventCategory


class ArtistListSerializer(serializers.ModelSerializer):
    show_count = serializers.SerializerMethodField()

    class Meta:
        model = Artist
        fields = ("id", "slug", "name", "profile_image", "profession", "languages", "category", "show_count")

    def get_show_count(self, obj):
        from django.utils import timezone as tz
        return obj.events.filter(date_time__gt=tz.now()).count()


class ArtistDetailSerializer(serializers.ModelSerializer):
    upcoming_shows = serializers.SerializerMethodField()

    class Meta:
        model = Artist
        fields = ("id", "slug", "name", "profile_image", "banner_image", "biography",
                  "profession", "languages", "category", "upcoming_shows")

    def get_upcoming_shows(self, obj):
        from django.utils import timezone as tz
        events = obj.events.filter(date_time__gt=tz.now()).order_by("date_time")
        return EventSerializer(events, many=True).data


class EventSerializer(serializers.ModelSerializer):
    event_code = serializers.CharField(max_length=50)
    booked_seats = serializers.SerializerMethodField()
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
    )

    class Meta:
        model = Event
        fields = (
            "id",
            "event_code",
            "name",
            "venue",
            "city",
            "state",
            "description",
            "poster_url",
            "banner_url",
            "category",
            "date_time",
            "ticket_price",
            "seats_available",
            "booked_seats",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "booked_seats", "created_at", "updated_at")

    def get_booked_seats(self, obj):
        booked = set()
        for seats in obj.bookings.filter(status="CONFIRMED").values_list(
            "seat_numbers", flat=True
        ):
            if seats:
                booked.update(seats)
        return sorted(booked)

    def validate_event_code(self, value):
        code = value.strip().upper()
        if not code:
            raise serializers.ValidationError("Event code is required.")
        return code

    def validate_city(self, value):
        normalized = value.strip()
        return normalized.title() if normalized else ""

    def validate_category(self, value):
        if value not in EventCategory.values:
            raise serializers.ValidationError("Invalid event category.")
        return value

    def validate_ticket_price(self, value):
        try:
            decimal_value = Decimal(str(value))
        except (InvalidOperation, TypeError, ValueError) as exc:
            raise serializers.ValidationError("Invalid ticket price.") from exc
        if decimal_value < 0:
            raise serializers.ValidationError("Ticket price cannot be negative.")
        return decimal_value

    def validate_seats_available(self, value):
        if isinstance(value, bool) or not isinstance(value, int):
            raise serializers.ValidationError("Seat quantity must be a whole number.")
        if value < 0:
            raise serializers.ValidationError("Seat quantity cannot be negative.")
        return value

    def validate_date_time(self, value):
        if timezone.is_naive(value):
            raise serializers.ValidationError(
                "Date and time must include timezone information."
            )
        if value <= timezone.now():
            raise serializers.ValidationError(
                "Event date and time must be in the future."
            )
        return value

    def validate(self, attrs):
        event_code = attrs.get("event_code")
        if not event_code:
            return attrs

        queryset = Event.objects.filter(event_code__iexact=event_code)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                {"event_code": "An event with this code already exists."}
            )
        return attrs
