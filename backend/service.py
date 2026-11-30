"""Read-only MySQL metrics for a future Retriever CARE dashboard.

All methods return plain dictionaries/lists suitable for serialization by an API.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Dict, List, Optional

from data.database import database_cursor


def _json_value(value):
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return float(value)
    return value


def _serialize(row: Dict) -> Dict:
    return {key: _json_value(value) for key, value in row.items()}


def calculate_change(current: int, previous: Optional[int]) -> Dict:
    """Compute week-over-week change. Percent is null if no valid baseline."""
    if previous is None:
        return {"request_change": None, "request_change_percent": None}
    delta = current - previous
    percentage = None if previous == 0 else round(100.0 * delta / previous, 2)
    return {"request_change": delta, "request_change_percent": percentage}


def get_summary_metrics() -> Dict:
    """Use the latest stored week, comparing to exactly seven days earlier."""
    with database_cursor() as cursor:
        cursor.execute(
            "SELECT current.week_start AS latest_week, "
            "current.total_requests AS requests_this_week, "
            "current.unique_students AS unique_students_this_week, "
            "current.food_pounds AS food_pounds_this_week, "
            "previous.total_requests AS requests_last_week "
            "FROM weekly_metrics AS current "
            "LEFT JOIN weekly_metrics AS previous "
            "ON previous.week_start = DATE_SUB(current.week_start, INTERVAL 7 DAY) "
            "ORDER BY current.week_start DESC LIMIT 1"
        )
        row = cursor.fetchone()
    if not row:
        return {"latest_week": None, "requests_this_week": None,
                "unique_students_this_week": None, "food_pounds_this_week": None,
                "requests_last_week": None, "request_change": None,
                "request_change_percent": None}
    result = _serialize(row)
    return {**result, **calculate_change(result["requests_this_week"], result["requests_last_week"])}


def get_weekly_metrics(limit: int = 12) -> List[Dict]:
    """Return the latest `limit` weeks in chronological order for charts."""
    if not isinstance(limit, int) or isinstance(limit, bool) or not 1 <= limit <= 520:
        raise ValueError("limit must be an integer between 1 and 520")
    with database_cursor() as cursor:
        cursor.execute(
            "SELECT week_start, `year`, `month`, iso_week, semester, "
            "total_requests, unique_students, food_pounds FROM weekly_metrics "
            "ORDER BY week_start DESC LIMIT %s",
            (limit,),
        )
        rows = cursor.fetchall()
    return [_serialize(row) for row in reversed(rows)]


def get_semester_metrics(semester: Optional[str] = None) -> Dict:
    """Return totals/averages for the newest year with that semester label.

    Semester-level 'unique_students' is intentionally not summed: individual
    students could appear in multiple weeks, so that would double-count people.
    """
    with database_cursor() as cursor:
        if semester is None:
            cursor.execute(
                "SELECT `year`, semester FROM weekly_metrics "
                "WHERE semester IS NOT NULL ORDER BY week_start DESC LIMIT 1"
            )
        else:
            cursor.execute(
                "SELECT `year`, semester FROM weekly_metrics "
                "WHERE semester = %s ORDER BY week_start DESC LIMIT 1",
                (semester,),
            )
        target = cursor.fetchone()
        if not target:
            return {"year": None, "semester": semester, "weeks": 0,
                    "total_requests": 0, "average_weekly_requests": None,
                    "total_food_pounds": 0.0}
        cursor.execute(
            "SELECT COUNT(*) AS weeks, SUM(total_requests) AS total_requests, "
            "ROUND(AVG(total_requests), 2) AS average_weekly_requests, "
            "COALESCE(SUM(food_pounds), 0) AS total_food_pounds "
            "FROM weekly_metrics WHERE `year`=%s AND semester=%s",
            (target["year"], target["semester"]),
        )
        aggregate = cursor.fetchone()
    return {"year": target["year"], "semester": target["semester"],
            **_serialize(aggregate)}


def get_latest_sync_status() -> Optional[Dict]:
    """Return the newest import attempt, including its status and timestamp."""
    with database_cursor() as cursor:
        cursor.execute(
            "SELECT sync_id, source_name, started_at, completed_at, status, "
            "rows_processed, rows_inserted, rows_updated, error_message "
            "FROM sync_runs ORDER BY sync_id DESC LIMIT 1"
        )
        row = cursor.fetchone()
    return _serialize(row) if row else None
