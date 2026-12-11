from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import IsAdminRole

from .filters import parse_event_filters
from .models import Event
from .pagination import EventPagination
from .selectors import all_events, upcoming_events
from .serializers import EventSerializer
from .services import create_event, delete_event, update_event


class EventListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        queryset = upcoming_events()
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                EventSerializer(page, many=True).data
            )
        return Response(EventSerializer(queryset, many=True).data)

    def post(self, request):
        if not IsAdminRole().has_permission(request, self):
            return Response(
                {
                    "error": {
                        "code": "PERMISSION_DENIED",
                        "message": "Administrator privileges are required.",
                    }
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event(validated_data=serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, event_id):
        try:
            return Event.objects.get(pk=event_id)
        except Event.DoesNotExist as exc:
            raise NotFound("Event not found.") from exc

    def get(self, request, event_id):
        event = self.get_object(event_id)
        return Response(EventSerializer(event).data)

    def put(self, request, event_id):
        if not IsAdminRole().has_permission(request, self):
            return Response(
                {
                    "error": {
                        "code": "PERMISSION_DENIED",
                        "message": "Administrator privileges are required.",
                    }
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        event = self.get_object(event_id)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        event = update_event(event=event, validated_data=serializer.validated_data)
        return Response(EventSerializer(event).data)

    def delete(self, request, event_id):
        if not IsAdminRole().has_permission(request, self):
            return Response(
                {
                    "error": {
                        "code": "PERMISSION_DENIED",
                        "message": "Administrator privileges are required.",
                    }
                },
                status=status.HTTP_403_FORBIDDEN,
            )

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
    permission_classes = (IsAuthenticated,)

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

        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            return paginator.get_paginated_response(
                EventSerializer(page, many=True).data
            )
        return Response(EventSerializer(queryset, many=True).data)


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
