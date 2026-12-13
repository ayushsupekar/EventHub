from django.urls import path

from .views import (
    AdminEventListView,
    AvailableCitiesView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    path("", EventListCreateView.as_view(), name="event-list-create"),
    path("/search", EventSearchView.as_view(), name="event-search"),
    path("/cities", AvailableCitiesView.as_view(), name="event-cities"),
    path("/<int:event_id>", EventDetailView.as_view(), name="event-detail"),
]

admin_urlpatterns = [
    path("events", AdminEventListView.as_view(), name="admin-event-list"),
]
