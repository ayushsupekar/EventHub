import uuid
from dataclasses import dataclass


@dataclass(frozen=True)
class PaymentResult:
    status: str
    transaction_id: uuid.UUID
    message: str


class PaymentGateway:
    def process(self, *, amount, method, simulation_result):
        raise NotImplementedError

    def refund(self, *, payment):
        raise NotImplementedError


class MockPaymentGateway(PaymentGateway):
    def process(self, *, amount, method, simulation_result):
        transaction_id = uuid.uuid4()
        if simulation_result == "SUCCESS":
            return PaymentResult("SUCCESS", transaction_id, "Mock payment successful.")
        return PaymentResult(
            "FAILED", transaction_id, "Mock payment failed as simulated."
        )

    def refund(self, *, payment):
        return PaymentResult(
            "REFUNDED", payment.transaction_id, "Mock refund successful."
        )
