# Retriever CARE — Retriever-Themed Frontend Prototype

React + TypeScript + Vite web interface for the Retriever CARE Basic Needs Impact & Demand Forecasting System.

**Development branch:** ui. This branch is independent of Lewis's FastAPI and the MySQL/ML service branch. Nothing on these pages is connected to a live backend.

## Run locally

Node.js 20.19+ or 22.12+ is required for Vite 8.

    npm ci
    npm run build
    npm run lint
    npm run dev

On Windows PowerShell, use npm.cmd instead of npm if script execution is restricted.

The local page usually appears at http://localhost:5173/.

## Interface

The visual design follows a gold-and-charcoal Retriever-inspired reference:
- Split gold-and-black welcome/login experience; original paw motif, not an official university logo
- Charcoal navigation sidebar and bright gold workspace
- Dashboard with fictional walk-in, screening, case and swipe-program metrics
- New **Demand Forecast** page with a chart of real Poisson-model calculations from the synthetic workbook
- Model transparency: 8-week prediction table, alpha, validation MAE/RMSE/R², and calendar assumptions
- Downloadable dashboard CSV (UI sample data) and forecast CSV (archived model output)
- Student Stories, Weekly Data Entry, and Messages preview screens

All pages remain accessible to the same demo roles as before: Admin and Staff see all pages; Leader sees Dashboard and Demand Forecast.

### Forecast data provenance (important)

The data/forecastPreview.ts snapshot was calculated with the project's current Poisson regression model on Retriever_CARE_Synthetic_Prototype.xlsx, using 105 usable training weeks through **August 31, 2026**. With alpha=3.0 and five ordered validation folds, CV MAE is about 6.56, RMSE about 9.51 and R² about 0.823. Eight recursive sample forecast weeks run from **September 7 to October 26, 2026**.

These dates are **now historical**; the page does not automatically retrain or make live predictions. The example assumes normal in-session future weeks without exams or breaks and an unbroken week-of-period count, which may be inaccurate. UI sample metrics on the rest of the dashboard come from data/mockData.ts; they are not produced by this model.

The reusable forecasting implementation lives on feature/data-ingestion-metrics under ml/forecast_service.py. Lewis must integrate it and provide an API contract for live refresh. Do not mistake his current /api/forecast mock for real predictions.

### Safety and privacy

The login is client-side demonstration logic, not secure authentication. Do not use real accounts or identifiable student data. Stories and Data Entry exist in local browser memory only. Messages do not get delivered. Neither uploading nor writing to MySQL is enabled through this UI.

## Next integration tasks

- Lewis: expose the true ml.forecast_service.generate_forecast result through a validated API; handle errors, run access checks server-side, and agree on calendar input sources
- UI: replace data/forecastPreview.ts with a typed API client, fetching valid model output and providing loading/error/empty states
- Team: connect approved weekly aggregates, preserve privacy controls, document the schema and API field definitions

See API_INTEGRATION_GUIDE.md on feature/data-ingestion-metrics.
