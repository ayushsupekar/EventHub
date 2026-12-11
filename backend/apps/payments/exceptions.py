from rest_framework.exceptions import APIException


class PaymentFailedError(APIException):
    status_code = 402
    default_detail = "Mock payment failed."
    default_code = "payment_failed"


class IdempotencyConflictError(APIException):
    status_code = 409
    default_detail = "This idempotency key was used with different checkout data."
    default_code = "idempotency_conflict"
