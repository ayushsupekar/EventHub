import uuid

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models

from apps.bookings.models import Booking
from apps.events.models import Event


class PaymentMethod(models.TextChoices):
    UPI = "UPI", "UPI"
    CREDIT_CARD = "CREDIT_CARD", "Credit Card"
    DEBIT_CARD = "DEBIT_CARD", "Debit Card"
    NET_BANKING = "NET_BANKING", "Net Banking"
    WALLET = "WALLET", "Wallet"


class PaymentStatus(models.TextChoices):
    PENDING = "PENDING", "Pending"
    SUCCESS = "SUCCESS", "Success"
    FAILED = "FAILED", "Failed"
    REFUNDED = "REFUNDED", "Refunded"


class Payment(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="payments"
    )
    event = models.ForeignKey(Event, on_delete=models.PROTECT, related_name="payments")
    booking = models.OneToOneField(
        Booking, on_delete=models.PROTECT, null=True, blank=True, related_name="payment"
    )
    transaction_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    idempotency_key = models.CharField(max_length=255)
    request_fingerprint = models.CharField(max_length=64)
    amount = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(0)]
    )
    currency = models.CharField(max_length=3, default="INR")
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    payment_status = models.CharField(
        max_length=10,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PENDING,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    refunded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "idempotency_key"],
                name="payment_user_idempotency_unique",
            ),
            models.CheckConstraint(
                condition=models.Q(amount__gte=0), name="payment_amount_gte_zero"
            ),
        ]
        indexes = [
            models.Index(
                fields=["user", "payment_status"], name="payment_user_status_idx"
            ),
        ]
