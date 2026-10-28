# Retriever CARE — Cross-Branch API Integration Guide

**Status: interface proposal (not an implemented endpoint specification)**  
**Snapshot:** 2026-10-23, based on committed versions of the three project branches.  
**Audience:** Lewis (FastAPI/backend), UI developer (React), and the MySQL/data-ingestion owner.

> **Read this first:** No frontend-to-backend connection has been implemented. The `ui` dashboard currently uses fabricated example values. The `feature/data-ingestion-metrics` branch has live-tested local MySQL functions, *not* HTTP routes. The `API-related-work---Lewis` branch implements basic HTTP routes, but its forecast result is still mocked. The SQL branch now also includes an independently tested, callable Poisson forecasting service; Lewis has not wired it into an endpoint. Do not assume any proposed metrics URL below exists until it is implemented and tested.

## 1. Architecture and responsibility boundaries

```text
React / TypeScript / Vite (ui branch)
       | fetch() / JSON over HTTP
       v
FastAPI (API-related-work---Lewis branch)
       | Python function calls after agreed integration
       +----> metrics.service (SQL branch) ----> MySQL weekly_metrics, sync_runs
       +----> ml.forecast_service (callable and tested; API integration pending)
```

- **UI developer:** React pages, request handling, render/loading/error states, charts and forms; consumes agreed endpoint responses.
- **Lewis:** HTTP routes and validation, server-side authorization, response models/error handling, CORS settings, integration of shared Python functions and ML inference.
- **SQL owner:** `schema/retriever_care.sql`, `data/database.py`, `data/ingestion.py`, `metrics/service.py`, tests, local database setup, field definitions.
- **Team decision:** Decide shared development hosting, data sources, role permissions, and how components will be merged. **Do not directly connect browser JavaScript to MySQL.** The current database runs on one developer's machine.

## 2. Existing endpoints on Lewis's branch — implemented now

Base URL while FastAPI is running locally: `http://127.0.0.1:8000`. Open `/docs` for automatically generated FastAPI docs.

| Method and route | Current request | Current response | Current limitation |
|---|---|---|---|
| `GET /api/health` | None | `{"status":"online","sprint":1}` | Health check only |
| `POST /api/upload` | `multipart/form-data` with field `file` | `{"status":"success","sheets_loaded":["ML_Weekly", ...]}` | Stores spreadsheet sheets in server RAM, **not MySQL** |
| `GET /api/forecast` | First upload a workbook with `ML_Weekly` | `{"status":"success","rows_processed":106,"predictions":[...]}` | Predictions come from a **temporary stub** in `ml_service.py`, not the real Poisson model |

**Relevant current source code:** Lewis's `main.py`, `ml_service.py`, `API_GUIDE.md` in `API-related-work---Lewis`.

### Important existing upload caveat

The current `/api/upload` handler invokes `pd.ExcelFile(io.BytesIO(contents))` **before** the CSV-specific branch. This will likely reject a valid CSV upload before `pd.read_csv` is reached. The route also advertises `.xls` support without ensuring all legacy-format readers are installed. Lewis should test these paths and fix them in his branch. File extension checking alone is not robust file validation. Store only approved synthetic or appropriately de-identified content during development.

Current `/api/forecast` returns HTTP 404 with `detail` if no `ML_Weekly` sheet has been uploaded. Its current prediction examples are hard-coded three-horizon values: `14.5`, `16.8`, `15.2`; they are **not** model measurements. The real eight-week model is now callable via `from ml.forecast_service import generate_forecast` on the `feature/data-ingestion-metrics` branch. Its JSON-compatible response and input validation are documented in `ML_SERVICE_GUIDE.md`. This does **not** change Lewis's current endpoint until the branches are integrated.

## 3. Proposed metrics HTTP endpoints — NOT IMPLEMENTED YET

The following are suggested routes for Lewis to add after integrating the SQL branch. They map directly to existing tested Python functions. These are **contract proposals**, not endpoints that the UI can call today.

### A. `GET /api/metrics/summary`

Backend: `from metrics.service import get_summary_metrics` then call `get_summary_metrics()`.

**Proposed 200 JSON example** (values observed against the 106-row synthetic workbook; not real pantry activity):

```json
{
  "latest_week": "2026-08-31",
  "requests_this_week": 3,
  "unique_students_this_week": 3,
  "food_pounds_this_week": 20.6,
  "requests_last_week": 9,
  "request_change": -6,
  "request_change_percent": -66.67
}
```

The comparison uses precisely seven days before the newest stored week. If the previous week is absent, change fields are `null`; if the previous request count is zero, percentage is `null`. An empty database returns all `null` fields. These are *latest available data*, **not necessarily this calendar week**.

### B. `GET /api/metrics/weekly?limit=12`

Backend: `get_weekly_metrics(limit=12)`.

**Proposed 200 JSON** (bare JSON array, chronological ascending, not nested under `data`):

```json
[
  {
    "week_start": "2026-08-24",
    "year": 2026,
    "month": 8,
    "iso_week": 35,
    "semester": "Summer",
    "total_requests": 9,
    "unique_students": 9,
    "food_pounds": 9.4
  },
  {
    "week_start": "2026-08-31",
    "year": 2026,
    "month": 8,
    "iso_week": 36,
    "semester": "Fall",
    "total_requests": 3,
    "unique_students": 3,
    "food_pounds": 20.6
  }
]
```

The example shows two of the three most recent rows, for brevity. Query parameter `limit`: integer, **1 through 520**, default 12. Reject out-of-range/noninteger values with HTTP 422 rather than returning server errors. Week labels are ISO `YYYY-MM-DD`. The function returns an empty list if no data exists.

### C. `GET /api/metrics/semester` or `GET /api/metrics/semester?semester=Fall`

Backend: `get_semester_metrics(semester: Optional[str] = None)`.

**Proposed 200 JSON example**:

```json
{
  "year": 2026,
  "semester": "Fall",
  "weeks": 1,
  "total_requests": 3.0,
  "average_weekly_requests": 3.0,
  "total_food_pounds": 20.6
}
```

Without a parameter, this selects the newest year+semester in the database. With `semester=Fall`, it selects the newest year having the exact provided label. A missing match yields `weeks: 0`, zeros for totals, `average_weekly_requests: null`, and `year: null`. Field `unique_students` is **not summed** across weeks because the same student may appear multiple times.

### D. `GET /api/metrics/sync`

Backend: `get_latest_sync_status()`.

**Proposed 200 JSON example**:

```json
{
  "sync_id": 2,
  "source_name": "Retriever_CARE_Synthetic_Prototype.xlsx",
  "started_at": "2026-10-22T23:54:44",
  "completed_at": "2026-10-22T23:54:45",
  "status": "success",
  "rows_processed": 106,
  "rows_inserted": 0,
  "rows_updated": 0,
  "error_message": null
}
```

With no sync history the existing function returns JSON `null`. DB timestamp serialization currently returns ISO strings **without a timezone suffix**, so the team should explicitly agree on a UTC-offset-aware policy for future production data.

## 4. Which existing UI metrics can actually use SQL data?

**Current UI page:** `Dashboard.tsx` calls `getDashboardData(range)` from `data/mockData.ts`; tabs are `today`, `week`, `month`, `year`. No network call is made.

| UI metric/screen | SQL support now? | Next action |
|---|---|---|
| Weekly request volume / historical chart | **Yes**; `get_weekly_metrics` | Add a new dashboard card/chart using the proposed weekly endpoint |
| Latest request count and weekly change | **Yes**; `get_summary_metrics` | Show latest-week date alongside KPI, never label it “today” |
| Latest unique students and food distributed | **Yes**, per week | Display latest-week counts; do not infer overall distinct students |
| Semester totals and averages | **Yes**; `get_semester_metrics` | Add semester section or filter |
| Last data import | **Yes**; `get_latest_sync_status` | Display sync status/timestamp |
| Walk-ins by morning/afternoon/evening | **No** | Requires event-time data / distinct metric definition, not inferable from weekly aggregates |
| Screened student percentage | **No** | Requires numerator and denominator with agreed privacy-safe source |
| Cases resolved and associated student count | **No** | Requires case-status source and counting definition |
| Save a Swipe enrollment, utilization, swipes lost | **No** | Requires swipe-program data and precise units/time windows |
| Stories / Messages | **No** | Currently UI-only; separate approved storage/auth/privacy design needed |
| Weekly Data Entry form | **Not connected** | Current form is browser-memory preview; persistence would require a validated authorized API endpoint |

**Key team decision:** Preserve the existing dashboard's non-SQL cards as conspicuously labeled mock values until a new data source is approved, or replace them with supported weekly aggregate metrics. Do not fabricate missing backend fields or equate pantry requests with walk-ins. Today/week/month/year aggregation would also need agreed definitions and potentially new queries; the SQL service currently supplies latest `N` *weeks*, not calendar-day counts.

## 5. Suggested frontend fetch interface (after Lewis implements the endpoints)

Use a centralized service module (for example, `api/metrics.ts` in the UI branch). Example only; it is not presently committed in the UI:

```ts
export interface SummaryMetrics {
  latest_week: string | null;
  requests_this_week: number | null;
  unique_students_this_week: number | null;
  food_pounds_this_week: number | null;
  requests_last_week: number | null;
  request_change: number | null;
  request_change_percent: number | null;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

export async function fetchSummaryMetrics(): Promise<SummaryMetrics> {
  const response = await fetch(`${API_BASE}/api/metrics/summary`);
  if (!response.ok) throw new Error(`Metrics request failed: ${response.status}`);
  return response.json() as Promise<SummaryMetrics>;
}
```

Set `VITE_API_BASE_URL` locally for development and do not store secrets in Vite environment variables (they are embedded in the public browser bundle). Keep separate loading, empty, error, and success states in React. Confirm same-origin/CORS configuration and authentication approach with Lewis.

## 6. Error and security contract to agree before use

**Recommended (proposed) HTTP behavior:**

- `200`: valid response, even if SQL returns `[]` or `null` for missing data as defined above.
- `422`: invalid query parameters (such as `limit=0` or `limit=abc`).
- `401` / `403`: missing credentials / insufficient role after backend authentication is implemented.
- `503` (or another agreed 5xx): MySQL unavailable. Log server-side details; send the browser a non-sensitive error.
- `400` or `422`: invalid spreadsheet content or unsupported type; return an actionable message without echoing personal data.
- Never return database passwords, connection strings, stack traces, or student-level records to the browser.
- CORS does **not** constitute authentication or authorization. The UI's current hard-coded demo accounts do not protect the API. Access must be enforced server-side.
- Use only synthetic or approved de-identified data during the prototype stage.

## 7. Development environment and integration order

1. **Lewis + SQL owner:** Agree on API response shapes and select a *shared* development database strategy. MySQL is currently on an individual Windows PC and cannot be assumed available at `localhost` on another team member's computer.
2. **Team:** Integrate schema, `data/`, and `metrics/` on a reviewed integration branch; use a real MySQL connection configured via server-side `.env`. Never commit passwords or make MySQL publicly accessible.
3. **Lewis:** Implement the four metrics HTTP routes above, preferably with response validation, controlled errors, input constraints, and backend tests. Decide whether uploaded workbooks should write to SQL (currently **no**).
4. **UI developer:** Create a metrics client module; add live-aggregate cards/chart(s) with loading/error/empty states. Keep unsupported UI metrics labeled mock until separate sources are approved.
5. **Lewis + ML owner:** Wire the existing `ml.forecast_service.generate_forecast(weekly_dataframe, horizon=8)` into the API after integrating branches. It returns model metadata, five-fold validation results, coefficients, history and eight future prediction records. See `ML_SERVICE_GUIDE.md` for the tested data contract and optional future calendar. Define HTTP status/error mapping, model freshness, and how database rows become lag-featured ML input; current MySQL `weekly_metrics` does not store the lag columns.
6. **Team:** Add server-side authentication and role enforcement before any real data is handled; run browser/API/database end-to-end tests.

## 8. Smoke-test checklist for first integrated milestone

- `GET /api/health` returns `{"status":"online","sprint":1}` from the running API.
- With the 106-week synthetic import, `GET /api/metrics/summary` shows latest `2026-08-31` and 3 requests.
- `GET /api/metrics/weekly?limit=3` returns exactly 3 rows ordered Aug 17, Aug 24, Aug 31, 2026.
- `GET /api/metrics/semester?semester=Fall` reports `2026`, 1 week, 3 requests for the bundled sample.
- `GET /api/metrics/sync` reflects the most recent importer execution and its status.
- Invalid `limit` returns an agreed client error without crashing the API.
- DB outage shows a usable error state in React and no exposed credentials.
- React does **not** depict demo walk-in/screening/swipe values as database measurements.

## 9. Code locations for owners

- **SQL branch:** `schema/retriever_care.sql`, `data/database.py`, `data/ingestion.py`, `metrics/service.py`, `SQL_SETUP.md`.
- **Lewis API branch:** `main.py`, `ml_service.py`, `API_GUIDE.md`.
- **UI branch:** `Dashboard.tsx`, `data/mockData.ts`, `DataEntry.tsx`, `App.tsx`, `auth/`, `components/`.

Branch names at this snapshot: `feature/data-ingestion-metrics`, `API-related-work---Lewis`, `ui`. **This document is only an integration specification; it does not add routes or connect the UI.**
