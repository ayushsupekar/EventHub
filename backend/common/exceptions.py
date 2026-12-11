from rest_framework.views import exception_handler


def eventhub_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    detail = getattr(exc, "detail", None)
    code = getattr(detail, "code", None) or getattr(
        exc, "default_code", "REQUEST_ERROR"
    )
    message = detail or "Request could not be processed."

    if isinstance(message, list):
        message = message[0]
    elif isinstance(message, dict):
        message = "One or more fields contain invalid data."

    response.data = {
        "error": {
            "code": str(code).upper(),
            "message": str(message),
            "details": response.data,
        }
    }
    return response
