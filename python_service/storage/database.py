"""SQLite storage layer initialized from database/schema.sql."""
from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from config import settings


def init_database(db_path: str | None = None, schema_path: str | None = None) -> str:
    target = Path(db_path or settings.database_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    schema = Path(schema_path or settings.schema_path).read_text(encoding="utf-8")
    with sqlite3.connect(str(target)) as conn:
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.executescript(schema)
        conn.commit()
    return str(target)


@contextmanager
def get_connection(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    target = db_path or settings.database_path
    conn = sqlite3.connect(target)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
