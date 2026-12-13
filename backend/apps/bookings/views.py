from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event
from common.permissions import IsAdminRole

from .models import Booking
from .pagination import BookingPagination
from .serializers import (
    AddSeatsSerializer,
    BookingSerializer,
    TicketQuantitySerializer,
)
from .services import add_event_seats, cancel_booking, create_direct_booking


class EventBookingView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, event_id):
        if getattr(settings, "PAYMENT_ENABLED", False):
            raise ValidationError(
                {
                    "payment": (
                        "Use the checkout payment workflow when payment mode "
                        "is enabled."
                    )
                }
            )

        serializer = TicketQuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            booking = create_direct_booking(
                user=request.user,
                event_id=event_id,
                tickets=serializer.validated_data["tickets"],
                seat_numbers=serializer.validated_data.get("seat_numbers", []),
            )
        except Event.DoesNotExist as exc:
            raise NotFound("Event not found.") from exc
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class AddSeatsView(APIView):
    permission_classes = (IsAuthenticated, IsAdminRole)

    def post(self, request, event_id):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            event = add_event_seats(
                event_id=event_id,
                seats=serializer.validated_data["seats"],
            )
        except Event.DoesNotExist as exc:
            raise NotFound("Event not found.") from exc
        return Response(
            {"id": event.id, "seats_available": event.seats_available},
            status=status.HTTP_200_OK,
        )


class MyBookingsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        queryset = (
            Booking.objects.filter(user=request.user)
            .select_related("event")
            .order_by("-booked_at", "-id")
        )
        paginator = BookingPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                BookingSerializer(page, many=True).data
            )
        return Response(BookingSerializer(queryset, many=True).data)


class CancelBookingView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, booking_id):
        try:
            booking = cancel_booking(user=request.user, booking_id=booking_id)
        except Booking.DoesNotExist as exc:
            raise NotFound("Booking not found.") from exc
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)
