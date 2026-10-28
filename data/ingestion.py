"""Import the synthetic workbook's ML_Weekly sheet into local MySQL.

Run from the repo root: python -m data.ingestion
"""

import argparse
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import pandas as pd

from data.database import connect

SHEET_NAME = "ML_Weekly"
WORKBOOK_NAMES = (
    "retriever_care_data.xlsx",
    "Retriever_CARE_Synthetic_Prototype.xlsx",
)

SOURCE_COLUMNS = {
    "Week_Start": "week_start",
    "Year": "year",
    "Month": "month",
    "ISO_Week": "iso_week",
    "Semester": "semester",
    "Week_of_Period": "week_of_period",
    "In_Session": "in_session",
    "Midterm_Flag": "midterm_flag",
    "Finals_Flag": "finals_flag",
    "Break_Flag": "break_flag",
    "Total_Requests": "total_requests",
    "Unique_Students": "unique_students",
    "Food_Pounds": "food_pounds",
}
DB_COLUMNS = tuple(SOURCE_COLUMNS.values())
OPTIONAL_NUMERIC = {"Week_of_Period", "Unique_Students", "Food_Pounds"}
FLAGS = {"In_Session", "Midterm_Flag", "Finals_Flag", "Break_Flag"}


def find_workbook(path: Optional[str] = None) -> Path:
    """Find the explicitly supplied or standard synthetic workbook path."""
    if path:
        workbook = Path(path)
        if not workbook.is_file():
            raise FileNotFoundError("Workbook does not exist: {}".format(workbook))
        return workbook
    for name in WORKBOOK_NAMES:
        workbook = Path(name)
        if workbook.is_file():
            return workbook
    raise FileNotFoundError(
        "No workbook found. Expected one of: " + ", ".join(WORKBOOK_NAMES)
    )


def _integer(value, field: str, row_number: int, optional: bool = False):
    if pd.isna(value):
        if optional:
            return None
        raise ValueError("Row {}: {} is missing".format(row_number, field))
    try:
        number = Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        raise ValueError("Row {}: {} must be an integer".format(row_number, field)) from exc
    if not number.is_finite() or number != number.to_integral_value() or number < 0:
        raise ValueError("Row {}: {} must be a non-negative integer".format(row_number, field))
    return int(number)


def _flag(value, field: str, row_number: int) -> int:
    if pd.isna(value):
        raise ValueError("Row {}: {} is missing".format(row_number, field))
    if isinstance(value, bool):
        return int(value)
    if isinstance(value, str):
        v = value.strip().lower()
        if v in ("true", "yes", "y"):
            return 1
        if v in ("false", "no", "n"):
            return 0
    numeric = _integer(value, field, row_number)
    if numeric not in (0, 1):
        raise ValueError("Row {}: {} must be 0 or 1".format(row_number, field))
    return numeric


def validate_weekly_data(df: pd.DataFrame) -> List[Dict]:
    """Convert spreadsheet rows to typed MySQL records; fail on malformed data.

    No data is persisted if validation fails. Dates must identify unique weeks.
    """
    missing = sorted(set(SOURCE_COLUMNS).difference(df.columns))
    if missing:
        raise ValueError("ML_Weekly is missing columns: " + ", ".join(missing))
    rows = []
    observed_dates = set()
    for index, (_, record) in enumerate(df.iterrows(), start=2):
        date_value = pd.to_datetime(record["Week_Start"], errors="coerce")
        if pd.isna(date_value):
            raise ValueError("Row {}: Week_Start is missing or invalid".format(index))
        week_start = date_value.date()
        if week_start in observed_dates:
            raise ValueError("Row {}: duplicate Week_Start {}".format(index, week_start))
        observed_dates.add(week_start)

        result = {"week_start": week_start}
        for source, target in SOURCE_COLUMNS.items():
            if source == "Week_Start":
                continue
            value = record[source]
            if source == "Semester":
                result[target] = None if pd.isna(value) else str(value).strip() or None
            elif source in FLAGS:
                result[target] = _flag(value, source, index)
            elif source == "Food_Pounds":
                if pd.isna(value):
                    result[target] = None
                else:
                    try:
                        decimal_value = Decimal(str(value))
                    except InvalidOperation as exc:
                        raise ValueError("Row {}: Food_Pounds is invalid".format(index)) from exc
                    if not decimal_value.is_finite() or decimal_value < 0:
                        raise ValueError("Row {}: Food_Pounds must be non-negative".format(index))
                    result[target] = decimal_value.quantize(Decimal("0.01"))
            else:
                result[target] = _integer(
                    value, source, index, optional=(source in OPTIONAL_NUMERIC)
                )

        if result["month"] not in range(1, 13):
            raise ValueError("Row {}: Month must be 1 through 12".format(index))
        if result["iso_week"] not in range(1, 54):
            raise ValueError("Row {}: ISO_Week must be 1 through 53".format(index))
        rows.append(result)
    return sorted(rows, key=lambda row: row["week_start"])


def upsert_weekly_rows(cursor, rows: List[Dict]) -> Tuple[int, int, int]:
    """Return inserted, changed and unchanged counts; reruns are idempotent."""
    columns_sql = ", ".join("`{}`".format(c) for c in DB_COLUMNS)
    placeholders = ", ".join(["%s"] * len(DB_COLUMNS))
    updates_sql = ", ".join(
        "`{0}` = new_row.`{0}`".format(c) for c in DB_COLUMNS if c != "week_start"
    )
    insert_sql = (
        "INSERT INTO weekly_metrics ({}) VALUES ({}) AS new_row "
        "ON DUPLICATE KEY UPDATE {}"
    ).format(columns_sql, placeholders, updates_sql)
    select_sql = "SELECT {} FROM weekly_metrics WHERE week_start = %s".format(columns_sql)

    inserted = updated = unchanged = 0
    for row in rows:
        cursor.execute(select_sql, (row["week_start"],))
        existing = cursor.fetchone()
        if existing is None:
            cursor.execute(insert_sql, tuple(row[c] for c in DB_COLUMNS))
            inserted += 1
        elif all(existing[c] == row[c] for c in DB_COLUMNS):
            unchanged += 1
        else:
            cursor.execute(insert_sql, tuple(row[c] for c in DB_COLUMNS))
            updated += 1
    return inserted, updated, unchanged


def import_workbook(path: Optional[str] = None) -> Dict:
    """Record every import attempt that can connect to MySQL, even on failure."""
    # Connect first so a missing/unreadable workbook can still be logged in sync_runs.
    connection = connect()
    cursor = None
    sync_id = None
    source = str(path or ", ".join(WORKBOOK_NAMES))[:255]
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "INSERT INTO sync_runs (source_name, status) VALUES (%s, 'running')",
            (source,),
        )
        sync_id = cursor.lastrowid
        connection.commit()

        workbook = find_workbook(path)
        cursor.execute("UPDATE sync_runs SET source_name=%s WHERE sync_id=%s",
                       (str(workbook)[:255], sync_id))
        frame = pd.read_excel(workbook, sheet_name=SHEET_NAME)
        rows = validate_weekly_data(frame)
        inserted, updated, unchanged = upsert_weekly_rows(cursor, rows)
        cursor.execute(
            "UPDATE sync_runs SET status='success', completed_at=CURRENT_TIMESTAMP, "
            "rows_processed=%s, rows_inserted=%s, rows_updated=%s WHERE sync_id=%s",
            (len(rows), inserted, updated, sync_id),
        )
        connection.commit()
        return {
            "sync_id": sync_id,
            "source": str(workbook),
            "rows_processed": len(rows),
            "rows_inserted": inserted,
            "rows_updated": updated,
            "rows_unchanged": unchanged,
            "status": "success",
        }
    except Exception as exc:
        connection.rollback()  # Never commit a partial import.
        if sync_id is not None:
            cursor.execute(
                "UPDATE sync_runs SET status='failed', completed_at=CURRENT_TIMESTAMP, "
                "error_message=%s WHERE sync_id=%s",
                (str(exc)[:60000], sync_id),
            )
            connection.commit()
        raise
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file", help="Workbook path; defaults to synthetic workbook")
    args = parser.parse_args()
    outcome = import_workbook(args.file)
    for key, value in outcome.items():
        print("{}: {}".format(key, value))


if __name__ == "__main__":
    main()
