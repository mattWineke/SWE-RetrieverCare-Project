# Retriever CARE — Reusable ML Forecast Service

This branch adds `ml.forecast_service.generate_forecast`: **tested standalone forecasting logic**, ready for eventual integration into Lewis's FastAPI branch after coordination. It does **not** change Lewis's branch, expose an HTTP endpoint, connect MySQL to inference, or store forecasts. The existing `retriever_care_ML_model.py` analysis/plotting script is preserved unchanged.

## Purpose and model parity

The function accepts a `pandas.DataFrame` in the `ML_Weekly` workbook format. It preserves the previous forecasting model's seven inputs, `Pipeline(StandardScaler(), PoissonRegressor(alpha=3.0,max_iter=1000))`, five ordered `TimeSeriesSplit` validation folds, and eight future weeks with recursive prediction lags by default. No import-time file reads, UI windows, model plotting, database connections, or web server are required.

### Basic Python usage

```python
import pandas as pd
from ml.forecast_service import generate_forecast

weekly_data = pd.read_excel("Retriever_CARE_Synthetic_Prototype.xlsx", sheet_name="ML_Weekly")
result = generate_forecast(weekly_data, horizon=8)
print(result["validation"]["mae"])
print(result["predictions"])
```

### Command-line smoke test (Windows PowerShell)

```powershell
.\.venv\Scripts\python.exe -m ml.run_forecast --file Retriever_CARE_Synthetic_Prototype.xlsx --horizon 8
.\.venv\Scripts\python.exe -m pytest -q tests/test_forecast_service.py
```

The CLI prints JSON; it does not display Matplotlib plots. To use an explicit academic calendar, supply `--future-calendar PATH.csv` with exactly `horizon` consecutive weeks and columns `Week_Start`, `Week_of_Period`, `In_Session`, `Midterm_Flag`, `Finals_Flag`, `Break_Flag`.

### Result format

A Python dictionary made entirely of JSON-compatible values:

- `status`, `model`, `alpha`, `forecast_horizon_weeks`
- `received_rows`, `usable_historical_weeks`, `excluded_incomplete_rows`
- `first_historical_week`, `last_historical_week` (ISO strings)
- `calendar_assumption` (states the future-calendar policy explicitly)
- `validation`: `folds`, `mae`, `rmse`, `r2`, `fold_mae_std`, per-fold metrics
- `feature_coefficients`: the seven named coefficient values
- `history`: historical date, actual request count, and optional out-of-sample CV prediction (null where no prediction)
- `predictions`: `[ {"week_horizon": 1, "week_start": "YYYY-MM-DD", "predicted_requests": 40.16...}, ... ]`

**Synthetic workbook parity check:** 106 input weeks; 105 usable model weeks because the first row lacks lag inputs; overall five-fold MAE around 6.56, RMSE 9.51 and R² 0.823. The first prediction is about 40.17 requests for 2026-09-07; last prediction about 52.67 for 2026-10-26. These are synthetic demonstrations, not verified demand forecasts. Float precision can vary slightly by scikit-learn version.

### Validation policy

Required columns: `Week_Start`, `Total_Requests`, `Week_of_Period`, `In_Session`, `Midterm_Flag`, `Finals_Flag`, `Break_Flag`, `Prior_Week_Requests`, `Prior_4W_Avg`. Date and numeric type coercion is applied to a copy. Rows with missing or unparseable required values are excluded **and their count is returned**, matching the original model's usable-row behavior. At least 12 complete weeks must remain for meaningful 5-fold validation. Duplicate usable dates, negative or fractional request totals, nonbinary flags, invalid period values and invalid forecast calendars raise explicit exceptions; the API will need to map these to suitable HTTP status codes.

The default future feature assumptions are **all future weeks in session**, no midterms, finals or breaks, and an uninterrupted increment of `Week_of_Period`. This preserves parity with the original script but is **not realistic across semester boundaries**. Callers should supply an accurate future calendar when available. Past lag features are read from the workbook; our current SQL table intentionally does **not** store those lag columns, so SQL-to-model feature preparation is a separate integration task.

### Integration boundary (Lewis)

```python
from ml.forecast_service import generate_forecast
# Inside the existing upload flow, after a validated ML_Weekly pandas DataFrame exists:
result = generate_forecast(weekly_dataframe, horizon=8)
```

Do not replace Lewis's mock forecast route or merge his branch without coordinating. The current API mock returns only three hardcoded forecast horizons; the new real service returns the eight-week model output shown above. Add proper error mapping, authentication, storage policy, and endpoint/response tests during integration.
