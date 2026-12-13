from django.core.management.base import BaseCommand

from apps.events.models import Artist, Event


ARTISTS = [
    {
        "slug": "zakir-khan",
        "name": "Zakir Khan",
        "profession": "Stand-up Comedian",
        "languages": "Hindi, English",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/06/Zakir-Khan.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/06/Zakir-Khan.jpg",
        "biography": (
            "Zakir Khan is one of India's most beloved stand-up comedians, known for his "
            "relatable storytelling about small-town life, heartbreak and the quintessential "
            "'Sakht Launda' persona. His specials on Amazon Prime have made him a household name."
        ),
        "event_codes": [
            "EVT-SEED-005",
            "EVT-SEED-070",
            "EVT-SEED-071",
            "EVT-SEED-072",
            "EVT-SEED-073",
            "EVT-SEED-116",
            "EVT-SEED-117",
            "EVT-SEED-118",
            "EVT-SEED-119",
            "EVT-SEED-120",
        ],
    },
    {
        "slug": "abhishek-upmanyu",
        "name": "Abhishek Upmanyu",
        "profession": "Stand-up Comedian",
        "languages": "Hindi, English",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/06/Abhishek-Upmanyu.jpg",
        "banner_image": "/images/banners/abhishek-upmanyu-thoda-pakao.jpg",
        "biography": (
            "Abhishek Upmanyu is celebrated for his deadpan delivery and sharp writing. "
            "His stories from small-town India and corporate life have earned him a massive "
            "following. His Netflix special 'Thoda Pakao' became an instant classic."
        ),
        "event_codes": [
            "EVT-SEED-038",
            "EVT-SEED-074",
            "EVT-SEED-075",
            "EVT-SEED-076",
            "EVT-SEED-077",
            "EVT-SEED-121",
            "EVT-SEED-122",
            "EVT-SEED-123",
        ],
    },
    {
        "slug": "samay-raina",
        "name": "Samay Raina",
        "profession": "Stand-up Comedian & Content Creator",
        "languages": "Hindi, English",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Samay-Raina.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Samay-Raina.jpg",
        "biography": (
            "Samay Raina is a stand-up comedian and the creator of India's Got Latent, "
            "the viral YouTube show that took India by storm. Known for his dark humour, "
            "chess commentary and unfiltered comedy style."
        ),
        "event_codes": [
            "EVT-SEED-024",
            "EVT-SEED-078",
            "EVT-SEED-079",
            "EVT-SEED-080",
            "EVT-SEED-124",
            "EVT-SEED-125",
        ],
    },
    {
        "slug": "biswa-kalyan-rath",
        "name": "Biswa Kalyan Rath",
        "profession": "Stand-up Comedian & Writer",
        "languages": "Hindi, English, Odia",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Biswa-Kalyan-Rath-.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Biswa-Kalyan-Rath-.jpg",
        "biography": (
            "Biswa Kalyan Rath is known for his sharp, intellectual humour and absurdist "
            "observations. Co-creator of the web series Laakhon Mein Ek, his stand-up "
            "specials like 'Biswa Mast Aadmi' showcase his unique comedic voice."
        ),
        "event_codes": [
            "EVT-SEED-023",
            "EVT-SEED-081",
            "EVT-SEED-082",
            "EVT-SEED-083",
            "EVT-SEED-084",
            "EVT-SEED-126",
            "EVT-SEED-127",
        ],
    },
    {
        "slug": "kenny-sebastian",
        "name": "Kenny Sebastian",
        "profession": "Stand-up Comedian & Musician",
        "languages": "English, Hindi, Kannada",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/06/Kenny-Sebastian.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/06/Kenny-Sebastian.jpg",
        "biography": (
            "Kenny Sebastian is a Bengaluru-based comedian and musician who blends music "
            "with comedy in his unique style. Known for his observational humour about "
            "South Indian life, relationships and everyday absurdities."
        ),
        "event_codes": [
            "EVT-SEED-014",
            "EVT-SEED-085",
            "EVT-SEED-086",
            "EVT-SEED-087",
            "EVT-SEED-088",
            "EVT-SEED-128",
            "EVT-SEED-129",
        ],
    },
    {
        "slug": "rahul-subramanian",
        "name": "Rahul Subramanian",
        "profession": "Stand-up Comedian",
        "languages": "English, Hindi",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Rahul-Subramaniam.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Rahul-Subramaniam.jpg",
        "biography": (
            "Rahul Subramanian is known for his surreal, absurdist humour and impeccable "
            "comic timing. His specials 'Kal Main Udega' and 'Rahul Talks to People' have earned "
            "him a dedicated fanbase across India."
        ),
        "event_codes": [
            "EVT-SEED-049",
            "EVT-SEED-089",
            "EVT-SEED-090",
            "EVT-SEED-091",
            "EVT-SEED-092",
            "EVT-SEED-130",
            "EVT-SEED-131",
        ],
    },
    {
        "slug": "anubhav-singh-bassi",
        "name": "Anubhav Singh Bassi",
        "profession": "Stand-up Comedian",
        "languages": "Hindi",
        "category": "comedy",
        "profile_image": "/images/artists/anubhav-singh-bassi.jpg",
        "banner_image": "/images/artists/anubhav-singh-bassi.jpg",
        "biography": (
            "Anubhav Singh Bassi is one of India's fastest-rising stand-up comedians, "
            "known for his hilarious takes on college life, relationships and Haryanvi "
            "culture. His YouTube specials have garnered hundreds of millions of views."
        ),
        "event_codes": [
            "EVT-SEED-093",
            "EVT-SEED-094",
            "EVT-SEED-095",
            "EVT-SEED-096",
            "EVT-SEED-097",
            "EVT-SEED-132",
            "EVT-SEED-133",
        ],
    },
    {
        "slug": "aakash-gupta",
        "name": "Aakash Gupta",
        "profession": "Stand-up Comedian",
        "languages": "Hindi, English",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Aakash-Gupta.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Aakash-Gupta.jpg",
        "biography": (
            "Aakash Gupta is a Delhi-based comedian known for his sharp observations "
            "and relatable humour about everyday Indian life. His energetic stage presence "
            "and witty writing have made him a fan favourite."
        ),
        "event_codes": [
            "EVT-SEED-048",
            "EVT-SEED-098",
            "EVT-SEED-099",
            "EVT-SEED-100",
            "EVT-SEED-101",
            "EVT-SEED-134",
            "EVT-SEED-135",
        ],
    },
    {
        "slug": "gaurav-gupta",
        "name": "Gaurav Gupta",
        "profession": "Stand-up Comedian",
        "languages": "Hindi, English",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Gaurav-Gupta.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Gaurav-Gupta.jpg",
        "biography": (
            "Gaurav Gupta is known for his sharp family comedy, Baniya humour and relatable "
            "everyday storytelling across India."
        ),
        "event_codes": [
            "EVT-SEED-050",
            "EVT-SEED-102",
            "EVT-SEED-103",
            "EVT-SEED-104",
            "EVT-SEED-105",
            "EVT-SEED-136",
            "EVT-SEED-137",
        ],
    },
    {
        "slug": "abish-mathew",
        "name": "Abish Mathew",
        "profession": "Stand-up Comedian & Host",
        "languages": "English, Hindi, Malayalam",
        "category": "comedy",
        "profile_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Abish-Mathew.jpg",
        "banner_image": "https://ellevenmedia.com/wp-content/uploads/2025/09/Abish-Mathew.jpg",
        "biography": (
            "Abish Mathew is a comedian, host and creator of the popular 'Son of Abish' "
            "talk show. Known for his quick wit, improvisational skills and ability to "
            "connect with audiences across India."
        ),
        "event_codes": [
            "EVT-SEED-051",
            "EVT-SEED-106",
            "EVT-SEED-107",
            "EVT-SEED-108",
            "EVT-SEED-109",
            "EVT-SEED-138",
            "EVT-SEED-139",
        ],
    },
]

# India's Got Latent multi-artist event
IGL_EVENT_CODE = "EVT-SEED-067"
IGL_ARTIST_SLUGS = ["samay-raina"]


class Command(BaseCommand):
    help = "Seed comedian artist profiles and associate them with comedy events"

    def handle(self, *args, **options):
        created = 0
        updated = 0

        for data in ARTISTS:
            event_codes = data["event_codes"]
            defaults = {k: v for k, v in data.items() if k != "event_codes"}
            artist, was_created = Artist.objects.update_or_create(
                slug=data["slug"],
                defaults=defaults,
            )
            if was_created:
                created += 1
            else:
                updated += 1

            matched_events = []
            for code in event_codes:
                try:
                    matched_events.append(Event.objects.get(event_code=code))
                except Event.DoesNotExist:
                    self.stdout.write(
                        self.style.WARNING(f"  Event {code} not found, skipping.")
                    )
            artist.events.set(matched_events)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(ARTISTS)} artist profiles "
                f"({created} created, {updated} updated)."
            )
        )
