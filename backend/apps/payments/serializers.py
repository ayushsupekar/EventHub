from rest_framework import serializers

from apps.bookings.serializers import MAX_POSITIVE_INT, validate_whole_number
from apps.payments.models import PaymentMethod


class CheckoutSerializer(serializers.Serializer):
    event_id = serializers.IntegerField(min_value=1)
    tickets = serializers.IntegerField(min_value=1, max_value=MAX_POSITIVE_INT)
    seat_numbers = serializers.ListField(
        child=serializers.CharField(max_length=10),
        required=False,
        default=list,
    )
    payment_method = serializers.ChoiceField(choices=PaymentMethod.values)
    simulation_result = serializers.ChoiceField(
        choices=("SUCCESS", "FAILED"), required=False, default="SUCCESS"
    )

    def validate(self, attrs):
        validate_whole_number(
            self.initial_data.get("tickets"),
            field_name="tickets",
            label="Ticket quantity",
        )
        return attrs
