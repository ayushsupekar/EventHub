from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("events", "0003_add_movie_category"),
    ]

    operations = [
        migrations.CreateModel(
            name="Artist",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("slug", models.SlugField(max_length=100, unique=True)),
                ("name", models.CharField(max_length=255)),
                ("profile_image", models.URLField(blank=True)),
                ("banner_image", models.URLField(blank=True)),
                ("biography", models.TextField(blank=True)),
                ("category", models.CharField(
                    max_length=20,
                    choices=[
                        ("comedy", "Comedy"),
                        ("concert", "Concert"),
                        ("theatre", "Theatre"),
                        ("other", "Other"),
                    ],
                    default="comedy",
                    db_index=True,
                )),
                ("languages", models.CharField(max_length=255, blank=True)),
                ("profession", models.CharField(max_length=255, blank=True)),
                ("events", models.ManyToManyField(
                    to="events.Event",
                    blank=True,
                    related_name="artists",
                )),
            ],
            options={"ordering": ["name"]},
        ),
    ]
