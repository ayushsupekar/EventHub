from rest_framework.views import exception_handler


def _extract_first_error(detail):
    if isinstance(detail, list):
        return _extract_first_error(detail[0]) if detail else None
    if isinstance(detail, dict):
        for value in detail.values():
            extracted = _extract_first_error(value)
            if extracted is not None:
                return extracted
        return None
    return detail


def eventhub_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    detail = getattr(exc, "detail", None)
    extracted = _extract_first_error(detail)
    code = getattr(extracted, "code", None) or getattr(detail, "code", None) or getattr(
        exc, "default_code", "REQUEST_ERROR"
    )
    message = extracted or "Request could not be processed."

    response.data = {
        "error": {
            "code": str(code).upper(),
            "message": str(message),
            "details": response.data,
        }
    }
    return response
