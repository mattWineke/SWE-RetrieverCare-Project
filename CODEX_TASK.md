# Codex Task: MySQL Ingestion + Current Metrics Layer

## Goal
Build a reusable data layer for the Retriever CARE dashboard so current operational metrics come from MySQL independently of the forecasting model.

Do NOT modify Lewis's API branch (`API-related-work---Lewis`) and do NOT build API endpoints yet. Work only on `feature/data-ingestion-metrics`.

## Existing project context
- Main ML model: `retriever_care_ML_model.py`
- Visualization script: `retriever_care_visualizations.py`
- Synthetic workbook: `Retriever_CARE_Synthetic_Prototype.xlsx`
- Current weekly data sheet: `ML_Weekly`
- Current columns include:
  - Week_Start
  - Year
  - Month
  - ISO_Week
  - Semester
  - Week_of_Period
  - In_Session
  - Midterm_Flag
  - Finals_Flag
  - Break_Flag
  - Prior_Week_Requests
  - Prior_4W_Avg
  - Total_Requests
  - Unique_Students
  - Food_Pounds

The repository currently uses only synthetic/privacy-safe data.

## Deliverables

### 1. Project structure
Create:

```text
data/
  __init__.py
  database.py
  ingestion.py
metrics/
  __init__.py
  service.py
tests/
  test_ingestion.py
  test_metrics.py
schema/
  retriever_care.sql
.env.example
requirements.txt
```

### 2. MySQL schema
Create a `weekly_metrics` table appropriate for the current aggregate weekly data.

Requirements:
- `week_start` should uniquely identify a week.
- Store the dashboard-facing aggregate fields:
  - year
  - month
  - iso_week
  - semester
  - week_of_period
  - in_session
  - midterm_flag
  - finals_flag
  - break_flag
  - total_requests
  - unique_students
  - food_pounds
- Include created/updated timestamps.
- Use sensible MySQL types and constraints.
- Make the schema safe to run during initial local setup.

Also create a small `sync_runs` table that records:
- sync id
- source name
- started_at
- completed_at
- status
- rows_processed
- rows_inserted
- rows_updated
- error_message

### 3. Database layer
In `data/database.py`:
- Read connection settings from environment variables.
- Never hard-code credentials.
- Provide a connection helper.
- Provide a transaction-safe way to execute inserts/updates.
- Prefer a lightweight MySQL driver rather than an ORM unless there is a strong reason otherwise.
- Add clear exceptions/messages for missing configuration.

Expected environment variables:

```text
DB_HOST
DB_PORT
DB_NAME
DB_USER
DB_PASSWORD
```

### 4. Ingestion
In `data/ingestion.py`:
- Read the current Excel workbook.
- Prefer `retriever_care_data.xlsx`; fall back to `Retriever_CARE_Synthetic_Prototype.xlsx`.
- Read sheet `ML_Weekly`.
- Validate required columns.
- Parse/coerce dates and numeric values safely.
- Ignore malformed rows with a clear warning or fail with a clear validation error when required fields are unusable.
- Upsert by `week_start` so rerunning ingestion does not duplicate weeks.
- Update existing rows if values changed.
- Record every import attempt in `sync_runs`.
- Return a structured summary of the sync.
- Add a CLI entry point so this works:

```bash
python -m data.ingestion
```

Do not persist `Prior_Week_Requests` or `Prior_4W_Avg` unless there is a compelling reason; those are model features that can be derived separately.

### 5. Metrics service
In `metrics/service.py`, create reusable functions that query MySQL and return plain Python dictionaries/lists suitable for an API layer.

At minimum:

```python
get_summary_metrics()
get_weekly_metrics(limit=12)
get_semester_metrics(semester=None)
get_latest_sync_status()
```

`get_summary_metrics()` should return at least:
- latest week
- requests_this_week
- unique_students_this_week
- food_pounds_this_week
- requests_last_week
- request_change
- request_change_percent

Handle missing prior-week data and division-by-zero safely.

`get_weekly_metrics(limit=12)` should return ordered weekly rows for charting.

`get_semester_metrics()` should return aggregate totals/averages for the requested or latest semester.

`get_latest_sync_status()` should expose the last ingestion status/timestamp so the dashboard can display data freshness.

### 6. Tests
Add tests that do not require a live production database.

Use mocks/fakes or a test abstraction to verify:
- required-column validation
- no duplicate row behavior on repeated ingestion
- changed-row update behavior
- summary metric calculations
- percent change behavior
- zero/empty previous-week handling

### 7. requirements.txt
Include only needed dependencies. Preserve current ML dependencies and add the MySQL/test dependencies required by this task.

### 8. README
Update README with:
- local MySQL setup
- environment configuration
- schema initialization
- ingestion command
- description of the metrics layer
- clear note that API integration is still separate
- clear note that current repo data is synthetic/privacy-safe

## Constraints
- Do not remove or rewrite the existing forecasting logic in this task.
- Do not touch `API-related-work---Lewis`.
- Do not add real student data or secrets.
- Do not commit a real `.env`.
- Keep code understandable for a student software-engineering project; avoid unnecessary framework complexity.
- Add docstrings/type hints where helpful.
- Preserve compatibility with Python 3.9 if practical.

## Acceptance criteria
The task is complete when:
1. A fresh local MySQL database can be initialized from `schema/retriever_care.sql`.
2. `python -m data.ingestion` imports the synthetic workbook without duplicate weeks on rerun.
3. The metrics service can return current summary, weekly trend, semester aggregate, and sync freshness data.
4. Tests pass.
5. README documents setup and usage.
