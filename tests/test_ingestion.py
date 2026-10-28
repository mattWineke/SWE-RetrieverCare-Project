"""Unit tests; no live MySQL connection needed."""

from datetime import date
from decimal import Decimal
from unittest.mock import Mock

import pandas as pd
import pytest

from data.ingestion import validate_weekly_data, upsert_weekly_rows


def make_frame(**replacements):
    row = {
        "Week_Start": "2026-09-07", "Year": 2026, "Month": 9,
        "ISO_Week": 37, "Semester": "Fall", "Week_of_Period": 2,
        "In_Session": 1, "Midterm_Flag": 0, "Finals_Flag": 0,
        "Break_Flag": 0, "Total_Requests": 42, "Unique_Students": 35,
        "Food_Pounds": 121.25,
    }
    row.update(replacements)
    return pd.DataFrame([row])


def test_required_column_validation():
    with pytest.raises(ValueError, match="missing columns: Week_Start"):
        validate_weekly_data(make_frame().drop(columns=["Week_Start"]))


def test_clean_values_are_typed():
    row = validate_weekly_data(make_frame())[0]
    assert row["week_start"] == date(2026, 9, 7)
    assert row["food_pounds"] == Decimal("121.25")
    assert row["total_requests"] == 42


def test_duplicate_weeks_rejected():
    df = pd.concat([make_frame(), make_frame()], ignore_index=True)
    with pytest.raises(ValueError, match="duplicate Week_Start"):
        validate_weekly_data(df)


def test_malformed_values_fail_before_db_update():
    with pytest.raises(ValueError, match="must be a non-negative integer"):
        validate_weekly_data(make_frame(Total_Requests=-5))


def test_initial_insert_then_unchanged_then_changed():
    original = validate_weekly_data(make_frame())[0]
    changed = validate_weekly_data(make_frame(Total_Requests=55))[0]
    cursor = Mock()
    cursor.fetchone.side_effect = [None, original, original]
    assert upsert_weekly_rows(cursor, [original]) == (1, 0, 0)
    assert upsert_weekly_rows(cursor, [original]) == (0, 0, 1)
    assert upsert_weekly_rows(cursor, [changed]) == (0, 1, 0)
    # SELECT+INSERT, SELECT, SELECT+UPDATE (UPSERT) = 5 statements
    assert cursor.execute.call_count == 5
