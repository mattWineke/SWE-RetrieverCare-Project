"""
ml_service.py
Robust Poisson Regression pipeline to process uploaded CSV DataFrames
and return clean, JSON-serializable dictionaries for FastAPI.
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import PoissonRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

FEATURES = [
    "Week_of_Period",
    "In_Session",
    "Midterm_Flag",
    "Finals_Flag",
    "Break_Flag",
    "Prior_Week_Requests",
    "Prior_4W_Avg",
]
TARGET_COLUMN = "Total_Requests"
DATE_COLUMN = "Week_Start"
ALPHA = 3.0
FUTURE_WEEKS = 8

def build_pipeline():
    return Pipeline([
        ("scaler", StandardScaler()),
        ("model", PoissonRegressor(alpha=ALPHA, max_iter=1000))
    ])

def process_ml_pipeline(df: pd.DataFrame) -> dict:
    """Cleans CSV DataFrame, performs auto-feature engineering if missing, and executes 8-week Poisson forecast."""
    clean_df = df.copy()

    if DATE_COLUMN not in clean_df.columns:
        raise ValueError(f"Missing required date column '{DATE_COLUMN}' in CSV.")
    if TARGET_COLUMN not in clean_df.columns:
        raise ValueError(f"Missing required target column '{TARGET_COLUMN}' in CSV.")

    # 1. Parse dates and sort
    clean_df[DATE_COLUMN] = pd.to_datetime(clean_df[DATE_COLUMN], errors="coerce")
    clean_df[TARGET_COLUMN] = pd.to_numeric(clean_df[TARGET_COLUMN], errors="coerce").fillna(0)
    clean_df = clean_df.dropna(subset=[DATE_COLUMN]).sort_values(DATE_COLUMN).reset_index(drop=True)

    # 2. Auto Feature Engineering (if columns don't exist in CSV)
    if "Week_of_Period" not in clean_df.columns:
        clean_df["Week_of_Period"] = range(1, len(clean_df) + 1)
    if "In_Session" not in clean_df.columns:
        clean_df["In_Session"] = 1
    if "Midterm_Flag" not in clean_df.columns:
        clean_df["Midterm_Flag"] = 0
    if "Finals_Flag" not in clean_df.columns:
        clean_df["Finals_Flag"] = 0
    if "Break_Flag" not in clean_df.columns:
        clean_df["Break_Flag"] = 0
    if "Prior_Week_Requests" not in clean_df.columns:
        clean_df["Prior_Week_Requests"] = clean_df[TARGET_COLUMN].shift(1).bfill().fillna(clean_df[TARGET_COLUMN])
    if "Prior_4W_Avg" not in clean_df.columns:
        clean_df["Prior_4W_Avg"] = clean_df[TARGET_COLUMN].shift(1).rolling(4, min_periods=1).mean().bfill().fillna(clean_df[TARGET_COLUMN])

    # 3. Ensure numeric dtypes and replace any Inf / NaN with 0.0 to prevent StandardScaler float64 errors
    for col in FEATURES + [TARGET_COLUMN]:
        clean_df[col] = pd.to_numeric(clean_df[col], errors="coerce").replace([np.inf, -np.inf], np.nan).fillna(0.0)

    if len(clean_df) < 5:
        raise ValueError("Dataset requires at least 5 valid weekly rows for time-series cross-validation.")

    X = clean_df[FEATURES]
    y = clean_df[TARGET_COLUMN].clip(lower=0.0)

    # 4. Chronological TimeSeries Cross Validation
    n_splits = min(5, max(2, len(clean_df) - 1))
    tscv = TimeSeriesSplit(n_splits=n_splits)
    cv_predictions = np.full(len(clean_df), np.nan)
    fold_list = []

    for fold, (train_idx, test_idx) in enumerate(tscv.split(X), start=1):
        try:
            model = build_pipeline()
            model.fit(X.iloc[train_idx], y.iloc[train_idx])
            preds = np.clip(model.predict(X.iloc[test_idx]), 0, None)
            cv_predictions[test_idx] = preds
            
            y_test = y.iloc[test_idx]
            fold_list.append({
                "fold": fold,
                "mae": float(round(mean_absolute_error(y_test, preds), 2)),
                "rmse": float(round(np.sqrt(mean_squared_error(y_test, preds)), 2)),
                "r2": float(round(r2_score(y_test, preds), 3))
            })
        except Exception:
            pass

    valid = ~np.isnan(cv_predictions)
    if np.any(valid):
        actual_valid = y.to_numpy()[valid]
        pred_valid = cv_predictions[valid]
        overall_mae = float(round(mean_absolute_error(actual_valid, pred_valid), 2))
        overall_rmse = float(round(np.sqrt(mean_squared_error(actual_valid, pred_valid)), 2))
        overall_r2 = float(round(r2_score(actual_valid, pred_valid), 3))
    else:
        overall_mae, overall_rmse, overall_r2 = 0.0, 0.0, 0.0

    overall_metrics = {
        "usable_weeks": int(len(clean_df)),
        "mae": overall_mae,
        "rmse": overall_rmse,
        "r2": overall_r2,
        "fold_details": fold_list
    }

    # 5. Fit Final Model on All Data
    final_model = build_pipeline()
    final_model.fit(X, y)

    # 6. Recursive 8-Week Forecast with Safety Bounds
    last_date = clean_df[DATE_COLUMN].max()
    last_week_period = int(clean_df["Week_of_Period"].iloc[-1])
    req_history = clean_df[TARGET_COLUMN].astype(float).tolist()
    max_observed = max(req_history) if req_history else 500.0
    forecast_rows = []

    for i in range(1, FUTURE_WEEKS + 1):
        future_date = last_date + pd.Timedelta(weeks=i)
        p_week = float(req_history[-1]) if req_history else 0.0
        p_4w = float(np.mean(req_history[-4:])) if len(req_history) >= 1 else p_week

        future_x = pd.DataFrame([{
            "Week_of_Period": last_week_period + i,
            "In_Session": 1,
            "Midterm_Flag": 0,
            "Finals_Flag": 0,
            "Break_Flag": 0,
            "Prior_Week_Requests": p_week,
            "Prior_4W_Avg": p_4w
        }])[FEATURES]

        for col in FEATURES:
            future_x[col] = future_x[col].replace([np.inf, -np.inf], np.nan).fillna(0.0)

        raw_pred = float(final_model.predict(future_x)[0])
        pred = float(np.clip(raw_pred, 0.0, max_observed * 5.0 + 1000.0))

        forecast_rows.append({
            "week_horizon": i,
            "date": future_date.strftime("%Y-%m-%d"),
            "predicted_requests": float(round(pred, 2))
        })
        req_history.append(pred)

    return {
        "metrics": overall_metrics,
        "forecast": forecast_rows
    }
