# Retriever CARE — SRS Version Two Preparation Notes

**Review basis:** Uploaded `Retriever_CARE_Software_Requirements_Specification (1).pdf`, SRS Version 0.1, dated September 18, 2026, 17 pages. These are preparation notes, **not** an edited or approved SRS v2. Statuses below refer to the development branches as reviewed October 23, 2026.

## Keep consistent with SRS v0.1

- System purpose: privacy-safe aggregate reporting and near-term weekly demand forecasting (sections 1.1–1.3).
- Staff/analyst is the primary actor; system administrator/developer maintains configuration (section 2.2 and use cases in section 5).
- Forecast target: `Total_Requests`; seven academic/lag features; Poisson regression with alpha 3.0 and `StandardScaler`; five time-ordered validation folds; eight-week forecasts (sections 2.4, 3, 4, 10.4).
- Synthetic data only for demos; require approved, non-identifiable aggregates for real use (BR-1, BR-7, FR-11, section 8.4).
- Preserve FR identifiers where possible so test evidence and diagrams trace consistently.

## What changed since v0.1

| v0.1 area | Current evidence | What to revise in v2 |
|---|---|---|
| 2.1 and 10.3 DB described as planned | `feature/data-ingestion-metrics` has a running MySQL schema with 106 weekly rows and a `sync_runs` audit trail | Update implementation status to "implemented and locally verified," but not deployed or integrated |
| Section 6 logical model and ER (page 11) | Proposed logical data model has source/import, weekly observations, model-run metadata, forecast artifacts; actual SQL has only `weekly_metrics` and `sync_runs` | Separate planned conceptual ER from *implemented physical* schema; note absent `ModelRun` and `Forecast` persistence |
| FR-1/FR-2/FR-4/FR-17 import and storage | Validating Excel importer inserts/upserts weekly aggregates; duplicate re-import unchanged; Python tests | Clarify Excel CLI ingestion implemented; browser UI form is preview-only; CSV/Python upload-to-DB is not integrated |
| FR-3 and FR-5, reporting section 9 | SQL metrics summarize latest week, history, semester and sync status | Note metrics are available via Python but API/dashboard do not yet consume SQL data |
| FR-6/FR-7/FR-8 | Existing analysis Poisson model runs; new `ml.forecast_service.generate_forecast` independently tested | Record reusable service with same model and explicit default academic-calendar assumptions; API integration pending |
| FR-9/FR-10/FR-12 | Analysis script plots validation, coefficients, forecasts; UI has demo graphs and CSV export | Distinguish script visualizations from web dashboard real-model charts/export |
| FR-13, FR-15, FR-16 | `.env` database configuration, `sync_runs` audit rows, proposed FastAPI metrics contracts | Model runs/forecasts are not persisted; API exposes health/upload/mock forecast, **not** DB metric endpoints |
| Section 7 and 10.1 frontend | React/TypeScript/Vite `ui` branch builds and passes lint; includes dashboard, stories, data entry, messages, demo login | Document frontend as demo; dashboard walk-ins/screening/swipes aren't derived from weekly SQL data |
| 8.4 access control | Demo-only client-side roles in UI | Real server authentication/authorization is **not implemented**. Do not label restricted dashboard access complete |

## Specific diagrams / tables to update

1. **Section 5 high-level use case diagram (page 9):** Retain the staff/analyst, approved aggregate source, and administrator. Mark UI-based import and production forecast review as pending end-to-end integration; the Python import path exists.
2. **Section 6.1.1 ER diagram (page 11):** Show physical tables `weekly_metrics` (PK `week_start`) and `sync_runs` (PK `sync_id`) separately from proposed `ModelRun` and `Forecast` future tables. Current importer does not link every weekly observation to an import by FK.
3. **Section 6.2 data dictionary (pages 11–12):** The physical `weekly_metrics` stores calendar fields and aggregate counts but not lag columns `Prior_Week_Requests`/`Prior_4W_Avg`; those remain input/derived model features. `Semester`, `Week_of_Period`, `Unique_Students`, and `Food_Pounds` can be nullable in the SQL schema. Add sync-run fields to the physical schema dictionary. Keep proposed forecast/run fields marked not persisted.
4. **Section 12.1 component diagram (page 16):** Illustrate React -> FastAPI -> SQL metrics and ML inference as integration interfaces; visually distinguish completed but separate modules from connected workflows.
5. **Section 12.2 forecasting activity diagram (page 16):** Add input validation/excluded-row count, ordered CV, final train, recursive forecast, optional future-calendar input, API delivery planned. Label forecast persistence as future work.
6. **Revision history / traceability:** Do not mark an FR "complete" merely because a mock exists. Add requirement-to-test mapping and short version-two changes table.

## Test evidence available as of this review

- MySQL local database: 106 synthetic weekly records imported; second import found 106 unchanged and 0 duplicates; ten SQL unit tests passed.
- SQL functions `get_summary_metrics`, `get_weekly_metrics`, `get_semester_metrics`, `get_latest_sync_status` were exercised against MySQL.
- UI branch: Vite production build and ESLint succeeded on the user's Windows environment; screenshots confirm main pages render. Demo behavior is not equivalent to end-to-end integration.
- ML service: 16 local pytest cases pass against the supplied workbook; five-fold results agree with original model to numerical tolerance; eight recursive predictions are JSON serializable.
- API branch: existing `/api/health`, `/api/upload` in-memory and `/api/forecast` with **hard-coded placeholder values**; endpoints have not yet been integrated with SQL or real forecasting.

## Decisions to settle with the team before approving v2

- Whether Dashboard metrics beyond the available weekly aggregates (daypart walk-ins, screenings, resolved cases, Save a Swipe) are in formal scope, and their approved aggregate data sources.
- Whether to keep the planned four-entity ER model or describe current SQL separately and defer run/forecast tables.
- How forecast academic-calendar flags are supplied, especially across semester boundaries.
- Which team member owns server-side authentication, secure deployment, new API endpoints, and the data ingestion UI.
- What constitutes acceptance testing for end-to-end ingest -> DB -> model -> API -> UI.
