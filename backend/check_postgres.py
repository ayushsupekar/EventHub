import os

import django
import psycopg

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.conf import settings  # noqa: E402

config = settings.DATABASES["default"]
connection = psycopg.connect(
    dbname=config["NAME"],
    user=config["USER"],
    password=config["PASSWORD"],
    host=config["HOST"],
    port=config["PORT"],
)
cursor = connection.cursor()

cursor.execute(
    "select tablename from pg_tables "
    "where schemaname=%s order by tablename",
    ("public",),
)
tables = [row[0] for row in cursor.fetchall()]
print("TABLE_COUNT", len(tables))
print("TABLES", tables)

cursor.execute(
    "select conrelid::regclass::text, conname "
    "from pg_constraint c join pg_namespace n on n.oid=c.connamespace "
    "where n.nspname=%s order by 1,2",
    ("public",),
)
constraints = cursor.fetchall()
print("CONSTRAINT_COUNT", len(constraints))
key_constraint_tables = ("events_event", "bookings_booking", "payments_payment")
print(
    "KEY_CONSTRAINTS",
    [row for row in constraints if row[0] in key_constraint_tables],
)

cursor.execute(
    "select tablename, indexname "
    "from pg_indexes where schemaname=%s order by tablename, indexname",
    ("public",),
)
indexes = cursor.fetchall()
print("INDEX_COUNT", len(indexes))
key_index_names = {
    "event_category_date_idx",
    "booking_user_status_idx",
    "booking_event_status_idx",
    "payment_user_status_idx",
    "payment_user_idempotency_unique",
}
print("KEY_INDEXES", [row for row in indexes if row[1] in key_index_names])

connection.close()
