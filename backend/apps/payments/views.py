from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event

from .exceptions import PaymentFailedError
from .models import Payment
from .serializers import CheckoutSerializer
from .services import checkout


class PaymentModeView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        return Response(
            {
                "payment_enabled": getattr(settings, "PAYMENT_ENABLED", False),
                "payment_provider": getattr(settings, "PAYMENT_PROVIDER", "mock"),
                "currency": "INR",
            }
        )


class CheckoutView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        if not getattr(settings, "PAYMENT_ENABLED", False):
            raise ValidationError(
                {"payment": "Mock payment mode is currently disabled."}
            )

        idempotency_key = request.headers.get("Idempotency-Key", "").strip()
        if not idempotency_key:
            raise ValidationError(
                {"idempotency_key": "Idempotency-Key header is required."}
            )

        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            payment, reused = checkout(
                user=request.user,
                idempotency_key=idempotency_key,
                **serializer.validated_data,
            )
        except Event.DoesNotExist as exc:
            raise NotFound("Event not found.") from exc

        if payment.payment_status == "FAILED":
            raise PaymentFailedError("Mock payment failed; no booking was created.")

        booking = payment.booking
        response_status = status.HTTP_200_OK if reused else status.HTTP_201_CREATED
        return Response(
            {
                "transaction_id": str(payment.transaction_id),
                "payment_status": payment.payment_status,
                "payment_method": payment.payment_method,
                "amount": str(payment.amount),
                "currency": payment.currency,
                "booking": {
                    "id": booking.id,
                    "tickets": booking.tickets,
                    "seat_numbers": booking.seat_numbers,
                    "status": booking.status,
                },
            },
            status=response_status,
        )


class MyPaymentsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        queryset = (
            Payment.objects.filter(user=request.user)
            .select_related("event", "booking")
            .order_by("-created_at")
        )
        payments = [
            {
                "id": payment.id,
                "transaction_id": str(payment.transaction_id),
                "event_id": payment.event_id,
                "event_name": payment.event.name,
                "amount": str(payment.amount),
                "currency": payment.currency,
                "payment_method": payment.payment_method,
                "payment_status": payment.payment_status,
                "created_at": payment.created_at,
                "refunded_at": payment.refunded_at,
            }
            for payment in queryset
        ]
        return Response({"count": len(payments), "results": payments})
