from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.permissions import IsAdminRole

pytestmark = pytest.mark.django_db


REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
REFRESH_URL = "/api/auth/refresh"
LOGOUT_URL = "/api/auth/logout"
ME_URL = "/api/auth/me"


def register_payload(**overrides):
    payload = {
        "username": "eventuser",
        "email": "user@example.com",
        "password": "ExampleStrongPassword123!",
        "confirm_password": "ExampleStrongPassword123!",
    }
    payload.update(overrides)
    return payload


def test_registration_creates_standard_user(api_client):
    response = api_client.post(
        REGISTER_URL, register_payload(is_staff=True), format="json"
    )

    assert response.status_code == 201
    user = get_user_model().objects.get(username="eventuser")
    assert user.email == "user@example.com"
    assert user.is_staff is False
    assert user.check_password("ExampleStrongPassword123!")
    assert "password" not in response.json()


def test_registration_rejects_duplicate_username_and_email(api_client):
    get_user_model().objects.create_user(
        username="eventuser",
        email="user@example.com",
        password="ExampleStrongPassword123!",
    )

    duplicate_username = api_client.post(
        REGISTER_URL,
        register_payload(email="another@example.com"),
        format="json",
    )
    duplicate_email = api_client.post(
        REGISTER_URL,
        register_payload(username="anotheruser"),
        format="json",
    )

    assert duplicate_username.status_code == 400
    assert duplicate_email.status_code == 400


@pytest.mark.parametrize(
    "overrides",
    [
        {"email": "invalid-email"},
        {"password": "short", "confirm_password": "short"},
        {"confirm_password": "DifferentPassword123!"},
    ],
)
def test_registration_rejects_invalid_input(api_client, overrides):
    response = api_client.post(
        REGISTER_URL, register_payload(**overrides), format="json"
    )

    assert response.status_code == 400
    assert "error" in response.json()


def test_login_returns_access_and_refresh_tokens(api_client):
    get_user_model().objects.create_user(
        username="eventuser",
        email="user@example.com",
        password="ExampleStrongPassword123!",
    )

    response = api_client.post(
        LOGIN_URL,
        {"username": "eventuser", "password": "ExampleStrongPassword123!"},
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access"]
    assert body["refresh"]
    assert body["user"]["username"] == "eventuser"
    assert "refresh" in response.cookies
    assert response.cookies["refresh"]["httponly"]


def test_login_rejects_invalid_credentials(api_client):
    response = api_client.post(
        LOGIN_URL,
        {"username": "eventuser", "password": "WrongPassword123!"},
        format="json",
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_admin_role_permission_rejects_regular_user_and_accepts_admin():
    regular_user = get_user_model()(username="regular", is_staff=False)
    admin_user = get_user_model()(username="admin", is_staff=True)
    request = APIRequestFactory().get(ME_URL)

    request.user = regular_user
    assert IsAdminRole().has_permission(request, None) is False

    request.user = admin_user
    assert IsAdminRole().has_permission(request, None) is True


def test_profile_requires_authentication(api_client):
    response = api_client.get(ME_URL)

    assert response.status_code == 401


def test_profile_returns_authenticated_user(api_client):
    user = get_user_model().objects.create_user(
        username="eventuser",
        email="user@example.com",
        password="ExampleStrongPassword123!",
    )
    api_client.force_authenticate(user=user)

    response = api_client.get(ME_URL)

    assert response.status_code == 200
    assert response.json()["username"] == "eventuser"
    assert "password" not in response.json()


def test_refresh_returns_new_access_token(api_client):
    user = get_user_model().objects.create_user(
        username="eventuser",
        password="ExampleStrongPassword123!",
    )
    refresh = RefreshToken.for_user(user)

    response = api_client.post(REFRESH_URL, {"refresh": str(refresh)}, format="json")

    assert response.status_code == 200
    assert response.json()["access"]


def test_logout_invalidates_refresh_token(api_client):
    user = get_user_model().objects.create_user(
        username="eventuser",
        password="ExampleStrongPassword123!",
    )
    refresh = RefreshToken.for_user(user)
    api_client.force_authenticate(user=user)

    response = api_client.post(LOGOUT_URL, {"refresh": str(refresh)}, format="json")

    assert response.status_code == 205
    refresh_response = api_client.post(
        REFRESH_URL,
        {"refresh": str(refresh)},
        format="json",
    )
    assert refresh_response.status_code == 401


def test_expired_refresh_token_is_rejected(api_client):
    user = get_user_model().objects.create_user(
        username="eventuser",
        password="ExampleStrongPassword123!",
    )
    refresh = RefreshToken.for_user(user)
    refresh.set_exp(lifetime=timedelta(seconds=-1))

    response = api_client.post(REFRESH_URL, {"refresh": str(refresh)}, format="json")

    assert response.status_code == 401
