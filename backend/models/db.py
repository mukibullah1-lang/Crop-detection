
import os
import sqlite3
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime, date

from dotenv import load_dotenv

# Backend directory
BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_DIR / ".env"

# Load environment variables if .env exists
if ENV_FILE.exists():
    load_dotenv(dotenv_path=ENV_FILE, override=True)

# SQLite database location
DB_PATH = Path(
    os.getenv("SQLITE_DB_PATH", str(BACKEND_DIR / "titans.db"))
)

if not DB_PATH.is_absolute():
    DB_PATH = BACKEND_DIR / DB_PATH

DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_db_config():
    return {
        "database": str(DB_PATH),
        "timeout": 30,
    }


def _convert_sql(sql):
    """Convert MySQL-style placeholders to SQLite placeholders."""
    return sql.replace("%s", "?")


def _convert_params(params):
    """Convert Python date/time values into SQLite-compatible strings."""
    if params is None:
        return ()

    converted = []

    for value in params:
        if isinstance(value, datetime):
            converted.append(value.isoformat(sep=" "))
        elif isinstance(value, date):
            converted.append(value.isoformat())
        else:
            converted.append(value)

    return tuple(converted)


@contextmanager
def get_db_connection():
    conn = sqlite3.connect(
        str(DB_PATH),
        timeout=30
    )

    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")

    try:
        yield conn
        conn.commit()

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def query_all(sql, params=None):
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            _convert_sql(sql),
            _convert_params(params)
        )

        return [dict(row) for row in cursor.fetchall()]


def query_one(sql, params=None):
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            _convert_sql(sql),
            _convert_params(params)
        )

        row = cursor.fetchone()
        return dict(row) if row else None


def execute(sql, params=None):
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            _convert_sql(sql),
            _convert_params(params)
        )

        return cursor.lastrowid, cursor.rowcount


def check_db_health():
    try:
        row = query_one("SELECT 1 AS ok")

        if row and row.get("ok") == 1:
            return True, None

        return False, "Database health check failed"

    except Exception as exc:
        return False, str(exc)
