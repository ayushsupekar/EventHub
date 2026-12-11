from django.conf import settings

from config.settings import DATABASES as base_databases


def test_postgresql_is_configured():
    assert base_databases["default"]["ENGINE"] == "django.db.backends.postgresql"


def test_mock_payment_mode_is_disabled_by_default():
    assert settings.PAYMENT_ENABLED is False
    assert settings.PAYMENT_PROVIDER == "mock"
