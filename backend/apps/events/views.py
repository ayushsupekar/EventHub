from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import IsAdminRole

from .filters import parse_event_filters
from .models import Artist, Event
from .pagination import EventPagination
from .selectors import all_events, upcoming_events
from .serializers import ArtistDetailSerializer, ArtistListSerializer, EventSerializer
from .services import create_event, delete_event, update_event


def apply_sort(queryset, sort):
    if sort == "price_asc":
        return queryset.order_by("ticket_price", "date_time", "id")
    if sort == "price_desc":
        return queryset.order_by("-ticket_price", "date_time", "id")
    if sort == "recent":
        return queryset.order_by("-created_at", "-id")
    return queryset.order_by("date_time", "id")


def require_admin(request):
    if IsAdminRole().has_permission(request, None):
        return None
    return Response(
        {
            "error": {
                "code": "PERMISSION_DENIED",
                "message": "Administrator privileges are required.",
            }
        },
        status=status.HTTP_403_FORBIDDEN,
    )


class EventListCreateView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        queryset = upcoming_events()
        city = request.query_params.get("city", "").strip()
        if city:
            queryset = queryset.filter(city__iexact=city)
        queryset = apply_sort(queryset, request.query_params.get("sort", "upcoming"))
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                EventSerializer(page, many=True).data
            )
        return Response(EventSerializer(queryset, many=True).data)

    def post(self, request):
        permission_error = require_admin(request)
        if permission_error:
            return permission_error

        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event(validated_data=serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventDetailView(APIView):
    permission_classes = (AllowAny,)

    def get_object(self, event_id):
        try:
            return Event.objects.get(pk=event_id)
        except Event.DoesNotExist as exc:
            raise NotFound("Event not found.") from exc

    def get(self, request, event_id):
        event = self.get_object(event_id)
        return Response(EventSerializer(event).data)

    def put(self, request, event_id):
        permission_error = require_admin(request)
        if permission_error:
            return permission_error

        event = self.get_object(event_id)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        event = update_event(event=event, validated_data=serializer.validated_data)
        return Response(EventSerializer(event).data)

    def delete(self, request, event_id):
        permission_error = require_admin(request)
        if permission_error:
            return permission_error

        event = self.get_object(event_id)
        try:
            delete_event(event=event)
        except ProtectedError:
            return Response(
                {
                    "error": {
                        "code": "EVENT_HAS_HISTORY",
                        "message": (
                            "Events with historical bookings or payments cannot be "
                            "deleted."
                        ),
                    }
                },
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventSearchView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        try:
            filters = parse_event_filters(request.query_params)
        except DjangoValidationError as exc:
            return Response(
                {
                    "error": {
                        "code": "INVALID_FILTER",
                        "message": "; ".join(exc.messages),
                    }
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        queryset = upcoming_events()
        if filters["name"]:
            queryset = queryset.filter(name__icontains=filters["name"])
        if filters["venue"]:
            queryset = queryset.filter(venue__icontains=filters["venue"])
        if filters["city"]:
            queryset = queryset.filter(city__iexact=filters["city"])
        if filters["category"]:
            queryset = queryset.filter(category=filters["category"])
        if filters["start_date"]:
            queryset = queryset.filter(date_time__date__gte=filters["start_date"])
        if filters["end_date"]:
            queryset = queryset.filter(date_time__date__lte=filters["end_date"])
        if filters["minimum"] is not None:
            queryset = queryset.filter(ticket_price__gte=filters["minimum"])
        if filters["maximum"] is not None:
            queryset = queryset.filter(ticket_price__lte=filters["maximum"])

        queryset = apply_sort(queryset, filters["sort"])
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                EventSerializer(page, many=True).data
            )
        return Response(EventSerializer(queryset, many=True).data)


class AvailableCitiesView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        cities = (
            upcoming_events()
            .exclude(city="")
            .values_list("city", flat=True)
            .distinct()
            .order_by("city")
        )
        return Response({"cities": list(cities)})


class AdminDashboardView(APIView):
    permission_classes = (IsAuthenticated, IsAdminRole)

    def get(self, request):
        from django.db.models import Sum

        from apps.bookings.models import Booking
        from apps.payments.models import Payment

        now = timezone.now()
        events = Event.objects.all()
        bookings = Booking.objects.all()
        return Response(
            {
                "total_events": events.count(),
                "upcoming_events": events.filter(date_time__gt=now).count(),
                "total_bookings": bookings.count(),
                "confirmed_bookings": bookings.filter(status="CONFIRMED").count(),
                "cancelled_bookings": bookings.filter(status="CANCELLED").count(),
                "available_seats": sum(
                    events.values_list("seats_available", flat=True)
                ),
                "simulated_revenue": str(
                    Payment.objects.filter(payment_status="SUCCESS").aggregate(
                        total=Sum("amount")
                    )["total"]
                    or 0
                ),
            }
        )


class AdminEventListView(APIView):
    permission_classes = (IsAuthenticated, IsAdminRole)

    def get(self, request):
        queryset = all_events()
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                EventSerializer(page, many=True).data
            )
        return Response(EventSerializer(queryset, many=True).data)


class ArtistListView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        category = request.query_params.get("category", "").strip()
        name = request.query_params.get("name", "").strip()
        queryset = Artist.objects.all()
        if category:
            queryset = queryset.filter(category=category)
        if name:
            queryset = queryset.filter(name__icontains=name)
        return Response(ArtistListSerializer(queryset, many=True).data)


class ArtistDetailView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request, slug):
        try:
            artist = Artist.objects.get(slug=slug)
        except Artist.DoesNotExist:
            return Response(
                {"error": {"code": "NOT_FOUND", "message": "Artist not found."}},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(ArtistDetailSerializer(artist).data)
