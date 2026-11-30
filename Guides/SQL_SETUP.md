# Retriever CARE — local MySQL setup

This branch contains the standalone **data ingestion and current-metrics layer**.
It does **not** import, modify, or depend on Lewis's API branch. Data is synthetic.

## 1. Install and start MySQL

Use **MySQL Community Server 8.4 LTS** (and, optionally, MySQL Workbench) on Windows.
MySQL Workbench is a client application: installing Workbench *alone* is not enough.
Start the MySQL Server service and connect in Workbench using your local root account.

## 2. Create the database and tables

In MySQL Workbench, open `schema/retriever_care.sql` and execute the complete script.
It is safe to execute more than once: it only uses `CREATE ... IF NOT EXISTS`.
This will create the `retriever_care` database with two tables:

- `weekly_metrics`: one row per `Week_Start`; holds only aggregate data.
- `sync_runs`: a log of import attempts, failures, and row counts.

Verify in Workbench:

```sql
USE retriever_care;
SHOW TABLES;
SELECT COUNT(*) FROM weekly_metrics;
```

Initially the count should be `0`, before ingestion.

## 3. Create a local application user (recommended)

Execute the following as a local MySQL administrator in Workbench, **replacing the
password placeholder with a strong password only on your machine**. Never commit
that password to Git or show it in screenshots:

```sql
CREATE USER IF NOT EXISTS 'retriever_app'@'localhost'
    IDENTIFIED BY 'REPLACE_WITH_A_STRONG_LOCAL_PASSWORD';
GRANT SELECT, INSERT, UPDATE ON retriever_care.* TO 'retriever_app'@'localhost';
```

If the user already exists, `CREATE USER IF NOT EXISTS` does not update its password.
Manage existing credentials separately if needed. This is for local development only.

## 4. Python environment (Windows PowerShell)

From the root of the `feature/data-ingestion-metrics` branch:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `.env` and update `DB_USER` and `DB_PASSWORD`. Set `DB_HOST=localhost` if
connecting with the `'retriever_app'@'localhost'` grant. The `.env` file is Git-ignored.
This project supports Python 3.9+ where dependencies allow, but Python 3.11 is an
easy local choice.

## 5. Import the synthetic Excel data

Keep `Retriever_CARE_Synthetic_Prototype.xlsx` in the repo root. Run:

```powershell
.\.venv\Scripts\python.exe -m data.ingestion
```

To import another workbook with the same `ML_Weekly` sheet layout:

```powershell
.\.venv\Scripts\python.exe -m data.ingestion --file 'C:\path\to\workbook.xlsx'
```

The first run should insert **106 weekly records** from the currently committed
synthetic workbook. A second identical run should insert 0, update 0, and report
106 unchanged. Changing a source week's values and rerunning will update it.
All records are validated *before* the transaction writes data; errors roll back
the data changes and are logged to `sync_runs` when MySQL is reachable.

Note: the Poisson ML script uses **105** usable training weeks because the
first week lacks prior-demand features. The SQL layer intentionally imports
all 106 weeks because those lag features are not stored in `weekly_metrics`.

## 6. Verify SQL after ingesting

In MySQL Workbench:

```sql
USE retriever_care;
SELECT COUNT(*) AS imported_weeks FROM weekly_metrics;
SELECT week_start, total_requests, unique_students, food_pounds
  FROM weekly_metrics ORDER BY week_start DESC LIMIT 10;
SELECT sync_id, status, rows_processed, rows_inserted, rows_updated,
       completed_at, error_message
  FROM sync_runs ORDER BY sync_id DESC LIMIT 5;
```

Expected first result with the supplied prototype workbook: `106`.

## 7. Test without requiring a running MySQL server

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

The unit tests validate parsing, duplicate handling, changed rows, and summary
metrics by using test fakes/mocks. These do **not** substitute for a live
local MySQL integration test.

## 8. What is intentionally not included

There are no FastAPI endpoints, no frontend/dashboard, and no changes to
`API-related-work---Lewis`. The `metrics.service` functions are standalone
and can be connected to an API at a later stage. The ingestion script does not
store student-level records or the lag features used by the ML model.
