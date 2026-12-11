from django.urls import path

from .views import CheckoutView, MyPaymentsView, PaymentModeView

urlpatterns = [
    path("checkout", CheckoutView.as_view(), name="payment-checkout"),
    path("me", MyPaymentsView.as_view(), name="my-payments"),
]

config_urlpatterns = [
    path("payment-mode", PaymentModeView.as_view(), name="payment-mode"),
]
