from rest_framework.exceptions import APIException


class InsufficientSeatsError(APIException):
    status_code = 409
    default_detail = "Not enough seats are available."
    default_code = "insufficient_seats"


class EventUnavailableError(APIException):
    status_code = 409
    default_detail = "The event is no longer available for booking."
    default_code = "event_unavailable"


class BookingConflictError(APIException):
    status_code = 409
    default_detail = "The booking cannot be cancelled in its current state."
    default_code = "booking_conflict"
