import pytest
from django.utils import timezone
from datetime import timedelta

from apps.events.models import Artist, Event


def make_event(code, category="comedy", days=10):
    return Event.objects.create(
        event_code=code,
        name=f"Show {code}",
        venue="Test Venue",
        city="Mumbai",
        category=category,
        date_time=timezone.now() + timedelta(days=days),
        ticket_price="499.00",
        seats_available=50,
    )


def make_artist(slug, category="comedy", events=None):
    artist = Artist.objects.create(
        slug=slug,
        name=slug.replace("-", " ").title(),
        profession="Stand-up Comedian",
        languages="Hindi",
        category=category,
    )
    if events:
        artist.events.set(events)
    return artist


@pytest.mark.django_db
class TestArtistModel:
    def test_artist_str(self):
        artist = make_artist("test-comedian")
        assert str(artist) == "Test Comedian"

    def test_artist_event_m2m(self):
        event = make_event("ART-001")
        artist = make_artist("comedian-a", events=[event])
        assert event in artist.events.all()
        assert artist in event.artists.all()

    def test_multiple_artists_one_event(self):
        event = make_event("ART-002")
        a1 = make_artist("comedian-b", events=[event])
        a2 = make_artist("comedian-c", events=[event])
        assert event.artists.count() == 2
        assert a1 in event.artists.all()
        assert a2 in event.artists.all()

    def test_artist_multiple_events(self):
        e1 = make_event("ART-003")
        e2 = make_event("ART-004")
        artist = make_artist("comedian-d", events=[e1, e2])
        assert artist.events.count() == 2

    def test_deleting_event_does_not_delete_artist(self):
        event = make_event("ART-005")
        artist = make_artist("comedian-e", events=[event])
        event.delete()
        artist.refresh_from_db()
        assert artist.pk is not None

    def test_artist_ordering_by_name(self):
        make_artist("zzz-comedian")
        make_artist("aaa-comedian")
        names = list(Artist.objects.values_list("name", flat=True))
        assert names == sorted(names)


@pytest.mark.django_db
class TestArtistListAPI:
    def test_list_all_artists(self, client):
        make_artist("list-a")
        make_artist("list-b")
        response = client.get("/api/artists")
        assert response.status_code == 200
        assert len(response.json()) == 2

    def test_filter_by_category(self, client):
        make_artist("comedy-artist", category="comedy")
        make_artist("concert-artist", category="concert")
        response = client.get("/api/artists?category=comedy")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["slug"] == "comedy-artist"

    def test_filter_by_name(self, client):
        make_artist("zakir-khan")
        make_artist("kenny-sebastian")
        response = client.get("/api/artists?name=zakir")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["slug"] == "zakir-khan"

    def test_show_count_only_upcoming(self, client):
        past_event = Event.objects.create(
            event_code="PAST-001",
            name="Past Show",
            venue="Venue",
            city="Delhi",
            category="comedy",
            date_time=timezone.now() - timedelta(days=1),
            ticket_price="299.00",
            seats_available=0,
        )
        future_event = make_event("FUTURE-001")
        artist = make_artist("show-count-test", events=[past_event, future_event])
        response = client.get("/api/artists")
        assert response.status_code == 200
        data = response.json()
        artist_data = next(d for d in data if d["slug"] == "show-count-test")
        assert artist_data["show_count"] == 1

    def test_list_no_auth_required(self, client):
        response = client.get("/api/artists")
        assert response.status_code == 200


@pytest.mark.django_db
class TestArtistDetailAPI:
    def test_detail_returns_artist(self, client):
        event = make_event("DETAIL-001")
        artist = make_artist("detail-comedian", events=[event])
        response = client.get(f"/api/artists/{artist.slug}")
        assert response.status_code == 200
        data = response.json()
        assert data["slug"] == "detail-comedian"
        assert data["name"] == "Detail Comedian"

    def test_detail_includes_upcoming_shows(self, client):
        event = make_event("DETAIL-002")
        artist = make_artist("shows-comedian", events=[event])
        response = client.get(f"/api/artists/{artist.slug}")
        assert response.status_code == 200
        shows = response.json()["upcoming_shows"]
        assert len(shows) == 1
        assert shows[0]["event_code"] == "DETAIL-002"

    def test_detail_excludes_past_shows(self, client):
        past = Event.objects.create(
            event_code="PAST-DET-001",
            name="Past",
            venue="V",
            city="C",
            category="comedy",
            date_time=timezone.now() - timedelta(days=1),
            ticket_price="0.00",
            seats_available=0,
        )
        artist = make_artist("past-shows-comedian", events=[past])
        response = client.get(f"/api/artists/{artist.slug}")
        assert response.status_code == 200
        assert response.json()["upcoming_shows"] == []

    def test_detail_404_for_unknown_slug(self, client):
        response = client.get("/api/artists/does-not-exist")
        assert response.status_code == 404

    def test_detail_no_auth_required(self, client):
        artist = make_artist("public-comedian")
        response = client.get(f"/api/artists/{artist.slug}")
        assert response.status_code == 200
