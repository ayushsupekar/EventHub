import pytest
from django.contrib.auth import get_user_model

pytestmark = pytest.mark.django_db


REGISTER_URL = "/api/auth/register"
ME_URL = "/api/auth/me"


def valid_payload(**overrides):
    payload = {
        "first_name": "Ayush",
        "last_name": "Supekar",
        "username": "ayush_supekar",
        "email": "ayush.profile@example.com",
        "password": "ExampleStrongPassword123!",
        "confirm_password": "ExampleStrongPassword123!",
    }
    payload.update(overrides)
    return payload


@pytest.mark.parametrize(
    "username",
    [
        "Ayush",
        "AYUSH",
        "ayush supekar",
        "ayush@123",
        "ayush-123",
        "ayush.supekar",
        "ab",
    ],
)
def test_registration_rejects_invalid_username(api_client, username):
    response = api_client.post(
        REGISTER_URL, valid_payload(username=username), format="json"
    )
    assert response.status_code == 400
    assert "username" in response.json()["error"]["details"]


def test_profile_patch_updates_allowed_fields_only(api_client):
    user = get_user_model().objects.create_user(
        username="profileuser",
        email="old@example.com",
        password="ExampleStrongPassword123!",
        first_name="Old",
    )
    api_client.force_authenticate(user=user)

    response = api_client.patch(
        ME_URL,
        {
            "first_name": "New",
            "last_name": "User",
            "email": "new@example.com",
            "preferred_city": "Vadodara",
            "is_staff": True,
            "username": "changedname",
        },
        format="json",
    )

    assert response.status_code == 200
    user.refresh_from_db()
    assert user.first_name == "New"
    assert user.last_name == "User"
    assert user.email == "new@example.com"
    assert user.username == "profileuser"
    assert user.is_staff is False
    assert response.json()["preferred_city"] == "Vadodara"


def test_profile_requires_authentication(api_client):
    response = api_client.get(ME_URL)
    assert response.status_code == 401
