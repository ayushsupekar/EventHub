# EventHub Architecture

## Overview

EventHub uses a modular monolith: a React frontend communicates with Django REST Framework APIs backed by PostgreSQL.

```mermaid
flowchart LR
    UI[React Frontend] -->|REST JSON / JWT| API[Django REST Framework]
    API --> Auth[Accounts]
    API --> Events[Events]
    API --> Bookings[Bookings]
    API --> Payments[Payments]
    Auth --> ORM[Django ORM]
    Events --> ORM
    Bookings --> ORM
    Payments --> ORM
    ORM --> DB[(PostgreSQL)]
```

## Booking and Payment Transactions

```mermaid
flowchart TD
    Request[Checkout Request] --> Lock[Lock Event Row]
    Lock --> Validate[Validate Inventory and Time]
    Validate --> Gateway[Mock Payment Gateway]
    Gateway --> Booking[Create Confirmed Booking]
    Booking --> Payment[Store Payment]
    Payment --> Commit[Atomic Commit]
```

The implementation uses `transaction.atomic()` and `select_for_update()` at booking, checkout, cancellation and inventory boundaries.
