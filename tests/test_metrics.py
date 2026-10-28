"""Read-path behavior without MySQL using a fake dictionary cursor."""

from contextlib import contextmanager
from datetime import date
from decimal import Decimal

import pytest

import metrics.service as service


class FakeCursor:
    def __init__(self, single=None, multiple=None):
        self.single = iter(single or [])
        self.multiple = multiple or []
        self.queries = []

    def execute(self, sql, params=None):
        self.queries.append((sql, params))

    def fetchone(self):
        return next(self.single, None)

    def fetchall(self):
        return self.multiple


def mock_cursor(monkeypatch, cursor):
    @contextmanager
    def fake_cursor(dictionary=True):
        yield cursor

    monkeypatch.setattr(service, "database_cursor", fake_cursor)


def test_summary_week_over_week_and_decimal(monkeypatch):
    cursor = FakeCursor(single=[{
        "latest_week": date(2026, 9, 7), "requests_this_week": 50,
        "unique_students_this_week": 40,
        "food_pounds_this_week": Decimal("101.25"),
        "requests_last_week": 40,
    }])
    mock_cursor(monkeypatch, cursor)
    result = service.get_summary_metrics()
    assert result["request_change"] == 10
    assert result["request_change_percent"] == 25.0
    assert result["food_pounds_this_week"] == 101.25
    assert result["latest_week"] == "2026-09-07"
    assert "INTERVAL 7 DAY" in cursor.queries[0][0]


def test_no_prior_week_and_zero_denominator():
    assert service.calculate_change(5, None) == {
        "request_change": None, "request_change_percent": None}
    assert service.calculate_change(5, 0) == {
        "request_change": 5, "request_change_percent": None}


def test_missing_rows(monkeypatch):
    mock_cursor(monkeypatch, FakeCursor())
    assert service.get_summary_metrics()["latest_week"] is None
    assert service.get_latest_sync_status() is None


def test_weekly_rows_order_and_bound(monkeypatch):
    cursor = FakeCursor(multiple=[{"week_start": date(2026, 9, 14)},
                                  {"week_start": date(2026, 9, 7)}])
    mock_cursor(monkeypatch, cursor)
    result = service.get_weekly_metrics(limit=2)
    assert result == [{"week_start": "2026-09-07"},
                      {"week_start": "2026-09-14"}]
    assert cursor.queries[0][1] == (2,)
    with pytest.raises(ValueError):
        service.get_weekly_metrics(limit=-1)


def test_semester_grouped_with_year(monkeypatch):
    cursor = FakeCursor(single=[
        {"year": 2026, "semester": "Fall"},
        {"weeks": 6, "total_requests": 200,
         "average_weekly_requests": Decimal("33.33"),
         "total_food_pounds": Decimal("780.50")},
    ])
    mock_cursor(monkeypatch, cursor)
    result = service.get_semester_metrics("Fall")
    assert result["year"] == 2026
    assert result["average_weekly_requests"] == 33.33
    assert result["total_food_pounds"] == 780.5
    assert cursor.queries[1][1] == (2026, "Fall")
