"""Fill an empty LOCAL database with the catalogue the Playwright tests browse.

It reuses the real seed files in db/seed/ in numeric order, so the browser tests see the
same questions, courses, templates and packs a new setup would. Nothing is sent to
Stripe, Mux or Supabase: those seeds only store ids as text.

Refuses any database that isn't on this machine.

Run from backend/, after `alembic upgrade head`:  python scripts/seed_e2e.py
"""
import asyncio
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

import asyncpg

SEED_DIR = Path(__file__).resolve().parents[1] / "db" / "seed"

# Row-level security needs Supabase's own `auth` schema, which plain Postgres lacks.
SKIP = {"002_enable_rls.sql"}

# The seeds were written before migration 012 added `publish_state`, and only set
# `published`. This keeps the two in step while they run, and is removed afterwards.
TABLES = ("questions", "templates", "courses", "lessons", "products")
SYNC_ON = """
CREATE FUNCTION e2e_sync_publish_state() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.publish_state := CASE WHEN NEW.published THEN 'published' ELSE 'draft' END;
  RETURN NEW;
END $$;
""" + "".join(
    f"CREATE TRIGGER e2e_sync BEFORE INSERT OR UPDATE ON {t} "
    "FOR EACH ROW EXECUTE FUNCTION e2e_sync_publish_state();\n"
    for t in TABLES
)
SYNC_OFF = "DROP FUNCTION e2e_sync_publish_state() CASCADE;"

# 014 only publishes the pack when it is given a price id. These values are never used.
EXTRA_ARGS = {
    "014_seed_domain_pack.py": [
        "--domain", "Risk", "--stripe-price-id", "price_e2e_dummy",
        "--storage-key", "e2e-dummy.pdf", "--file-size", "1",
    ],
}

# The page sweeps open this template by id (accessibility and responsive-widths specs).
# Seeds use random ids, so give one paid template that id. product_contents has no
# foreign key to templates, so both rows are updated together.
FIXED_TEMPLATE_ID = """
WITH old AS (SELECT id FROM templates WHERE slug = 'vendor-risk-assessment-scorecard'),
     moved AS (UPDATE product_contents SET content_id = '4935c92a-3138-4dd4-9c70-1d23beb0a8b4'
               WHERE content_id = (SELECT id FROM old))
UPDATE templates SET id = '4935c92a-3138-4dd4-9c70-1d23beb0a8b4'
WHERE id = (SELECT id FROM old);
"""


async def main() -> None:
    url = os.environ["DATABASE_URL"]
    if urlsplit(url).hostname not in {"localhost", "127.0.0.1"}:
        sys.exit("seed_e2e.py only runs against a local database.")

    conn = await asyncpg.connect(url)
    try:
        await conn.execute(SYNC_ON)
        for path in sorted(SEED_DIR.iterdir()):
            if path.name in SKIP:
                continue
            if path.suffix == ".sql":
                await conn.execute(path.read_text(encoding="utf-8"))
            elif path.suffix == ".py":
                subprocess.run([sys.executable, str(path), *EXTRA_ARGS.get(path.name, [])], check=True)
            else:
                continue
            print("seeded", path.name)
        await conn.execute(SYNC_OFF)
        await conn.execute(FIXED_TEMPLATE_ID)
        for table in TABLES:
            count = await conn.fetchval(f"SELECT count(*) FROM {table} WHERE published")
            print(f"{table}: {count} published")
            if not count:
                sys.exit(f"No published {table}, so the browser tests would check empty pages.")
    finally:
        await conn.close()


asyncio.run(main())
