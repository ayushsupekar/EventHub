# EventHub Database Design

## Entities

- User: Django built-in user model.
- Event: catalog inventory with unique code and database constraints.
- Booking: user/event association, quantity, total price and status.
- Payment: user/event/optional booking payment record with idempotency and mock transaction identity.

## Relationships

```mermaid
erDiagram
    USER ||--o{ BOOKING : owns
    EVENT ||--o{ BOOKING : receives
    USER ||--o{ PAYMENT : owns
    EVENT ||--o{ PAYMENT : receives
    BOOKING ||--o| PAYMENT : has

    USER {
        bigint id PK
        varchar username UK
        varchar email
        boolean is_staff
    }
    EVENT {
        bigint id PK
        varchar event_code UK
        varchar name
        varchar venue
        varchar category
        datetime date_time
        decimal ticket_price
        integer seats_available
    }
    BOOKING {
        bigint id PK
        bigint user_id FK
        bigint event_id FK
        integer tickets
        decimal total_price
        varchar status
        datetime cancelled_at
    }
    PAYMENT {
        bigint id PK
        bigint user_id FK
        bigint event_id FK
        bigint booking_id FK
        uuid transaction_id UK
        varchar idempotency_key
        decimal amount
        varchar payment_status
        datetime refunded_at
    }
```
