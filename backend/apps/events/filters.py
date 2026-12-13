from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError
from django.utils.dateparse import parse_date

from .models import EventCategory


def parse_event_filters(params):
    name = params.get("name", "").strip()
    venue = params.get("venue", "").strip()
    city = params.get("city", "").strip()
    category = params.get("category", "").strip().lower()

    if category and category not in EventCategory.values:
        raise ValidationError("Invalid event category.")

    start_date = parse_date(params.get("start_date", ""))
    end_date = parse_date(params.get("end_date", ""))
    if params.get("start_date") and start_date is None:
        raise ValidationError("Invalid start_date format. Use YYYY-MM-DD.")
    if params.get("end_date") and end_date is None:
        raise ValidationError("Invalid end_date format. Use YYYY-MM-DD.")
    if start_date and end_date and start_date > end_date:
        raise ValidationError("start_date cannot be after end_date.")

    minimum = parse_decimal(params.get("min_price"), "min_price")
    maximum = parse_decimal(params.get("max_price"), "max_price")
    sort = params.get("sort", "upcoming").strip().lower()
    if sort not in {"upcoming", "price_asc", "price_desc", "recent"}:
        raise ValidationError("Invalid sort value.")
    if minimum is not None and minimum < 0:
        raise ValidationError("min_price cannot be negative.")
    if maximum is not None and maximum < 0:
        raise ValidationError("max_price cannot be negative.")
    if minimum is not None and maximum is not None and minimum > maximum:
        raise ValidationError("min_price cannot be after max_price.")

    return {
        "name": name,
        "venue": venue,
        "city": city,
        "category": category,
        "start_date": start_date,
        "end_date": end_date,
        "minimum": minimum,
        "maximum": maximum,
        "sort": sort,
    }


def parse_decimal(value, field_name):
    if not value:
        return None
    try:
        return Decimal(value)
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise ValidationError(f"Invalid {field_name} value.") from exc
