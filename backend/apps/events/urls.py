from django.urls import path

from .views import (
    AdminEventListView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    path("", EventListCreateView.as_view(), name="event-list-create"),
    path("/search", EventSearchView.as_view(), name="event-search"),
    path("/<int:event_id>", EventDetailView.as_view(), name="event-detail"),
]

admin_urlpatterns = [
    path("events", AdminEventListView.as_view(), name="admin-event-list"),
]
