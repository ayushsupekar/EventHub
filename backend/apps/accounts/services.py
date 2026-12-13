from typing import Any

from django.contrib.auth import authenticate, get_user_model
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def register_user(
    *,
    username: str,
    email: str,
    password: str,
    first_name: str = "",
    last_name: str = "",
) -> Any:
    if User.objects.filter(username__iexact=username).exists():
        raise ValidationError({"username": "A user with this username already exists."})
    if User.objects.filter(email__iexact=email).exists():
        raise ValidationError({"email": "A user with this email already exists."})

    return User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        is_staff=False,
    )


def login_user(*, username: str, password: str) -> dict[str, Any]:
    user = authenticate(username=username, password=password)
    if user is None:
        raise AuthenticationFailed(
            "The username or password is incorrect.",
            code="invalid_credentials",
        )

    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": user,
    }


def refresh_access_token(*, refresh_token: str) -> str:
    try:
        refresh = RefreshToken(refresh_token)
        return str(refresh.access_token)
    except Exception as exc:
        raise AuthenticationFailed(
            "The refresh token is invalid or expired.",
            code="invalid_refresh_token",
        ) from exc


def blacklist_refresh_token(*, refresh_token: str) -> None:
    try:
        RefreshToken(refresh_token).blacklist()
    except Exception as exc:
        raise ValidationError({"refresh": "The refresh token is invalid."}) from exc
