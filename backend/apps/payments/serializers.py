from rest_framework import serializers

from apps.payments.models import PaymentMethod


class CheckoutSerializer(serializers.Serializer):
    event_id = serializers.IntegerField(min_value=1)
    tickets = serializers.IntegerField(min_value=1)
    payment_method = serializers.ChoiceField(choices=PaymentMethod.values)
    simulation_result = serializers.ChoiceField(
        choices=("SUCCESS", "FAILED"), required=False, default="SUCCESS"
    )

    def validate(self, attrs):
        raw_tickets = self.initial_data.get("tickets")
        if isinstance(raw_tickets, (str, bool)) or not isinstance(raw_tickets, int):
            raise serializers.ValidationError(
                {"tickets": "Ticket quantity must be a whole number."}
            )
        return attrs
