"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.bookings.views import (
    AddSeatsView,
    CancelBookingView,
    EventBookingView,
    MyBookingsView,
)
from apps.events.views import (
    AdminDashboardView,
    AdminEventListView,
    ArtistDetailView,
    ArtistListView,
    AvailableCitiesView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)
from apps.payments.urls import config_urlpatterns
from apps.payments.urls import urlpatterns as payment_urlpatterns

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/events", EventListCreateView.as_view(), name="event-list-create"),
    path("api/events/search", EventSearchView.as_view(), name="event-search"),
    path("api/events/cities", AvailableCitiesView.as_view(), name="event-cities"),
    path("api/events/<int:event_id>", EventDetailView.as_view(), name="event-detail"),
    path(
        "api/events/<int:event_id>/book", EventBookingView.as_view(), name="event-book"
    ),
    path(
        "api/events/<int:event_id>/add-seats",
        AddSeatsView.as_view(),
        name="event-add-seats",
    ),
    path("api/bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path(
        "api/bookings/<int:booking_id>/cancel",
        CancelBookingView.as_view(),
        name="booking-cancel",
    ),
    path("api/artists", ArtistListView.as_view(), name="artist-list"),
    path("api/artists/<slug:slug>", ArtistDetailView.as_view(), name="artist-detail"),
    path("api/admin/dashboard", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("api/admin/events", AdminEventListView.as_view(), name="admin-event-list"),
    path("api/payments/", include(payment_urlpatterns)),
    path("api/config/", include(config_urlpatterns)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]
