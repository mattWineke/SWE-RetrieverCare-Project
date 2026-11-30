"""MySQL connection helpers. Credentials are read from environment/.env only."""

import os
from contextlib import contextmanager
from typing import Iterator

from dotenv import load_dotenv


class DatabaseConfigurationError(RuntimeError):
    """Raised when the local database connection is not configured."""


def connection_settings() -> dict:
    """Return validated connection settings without exposing secrets in errors."""
    load_dotenv()
    names = ("DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD")
    missing = [name for name in names if not os.getenv(name)]
    if missing:
        raise DatabaseConfigurationError(
            "Missing database environment variables: " + ", ".join(missing)
            + ". Copy .env.example to .env and set local credentials."
        )
    try:
        port = int(os.getenv("DB_PORT", "3306"))
    except ValueError as exc:
        raise DatabaseConfigurationError("DB_PORT must be an integer.") from exc
    if not 1 <= port <= 65535:
        raise DatabaseConfigurationError("DB_PORT must be between 1 and 65535.")
    return {
        "host": os.environ["DB_HOST"],
        "port": port,
        "database": os.environ["DB_NAME"],
        "user": os.environ["DB_USER"],
        "password": os.environ["DB_PASSWORD"],
        "connection_timeout": 10,
    }


def connect():
    """Open a MySQL connection. Install mysql-connector-python first."""
    import mysql.connector

    return mysql.connector.connect(**connection_settings())


@contextmanager
def database_cursor(dictionary: bool = True) -> Iterator:
    """Yield a cursor; commit on success, roll back on an exception."""
    connection = connect()
    cursor = None
    try:
        cursor = connection.cursor(dictionary=dictionary)
        yield cursor
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()
