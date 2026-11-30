"""
ml_service.py
Poisson Regression pipeline to process uploaded CSV DataFrames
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
    """Cleans CSV DataFrame, executes 5-fold CV, fits final model, and predicts 8 future weeks."""
    # Check for required ML columns before processing
    missing_cols = [col for col in [DATE_COLUMN, TARGET_COLUMN] + FEATURES if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Invalid ML CSV format. Missing required columns: {', '.join(missing_cols)}")

    clean_df = df.copy()
    clean_df[DATE_COLUMN] = pd.to_datetime(clean_df[DATE_COLUMN], errors="coerce")
    for col in FEATURES + [TARGET_COLUMN]:
        clean_df[col] = pd.to_numeric(clean_df[col], errors="coerce")
    
    clean_df = clean_df.dropna(subset=[DATE_COLUMN] + FEATURES + [TARGET_COLUMN]).sort_values(DATE_COLUMN).reset_index(drop=True)
    
    if len(clean_df) < 10:
        raise ValueError("Dataset requires at least 10 valid weekly rows for time-series cross-validation.")

    X = clean_df[FEATURES]
    y = clean_df[TARGET_COLUMN]

    # 1. Five-Fold TimeSeries Cross Validation
    tscv = TimeSeriesSplit(n_splits=5)
    cv_predictions = np.full(len(clean_df), np.nan)
    fold_list = []

    for fold, (train_idx, test_idx) in enumerate(tscv.split(X), start=1):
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

    valid = ~np.isnan(cv_predictions)
    actual_valid = y.to_numpy()[valid]
    pred_valid = cv_predictions[valid]

    overall_metrics = {
        "usable_weeks": int(len(clean_df)),
        "mae": float(round(mean_absolute_error(actual_valid, pred_valid), 2)),
        "rmse": float(round(np.sqrt(mean_squared_error(actual_valid, pred_valid)), 2)),
        "r2": float(round(r2_score(actual_valid, pred_valid), 3)),
        "fold_details": fold_list
    }

    # 2. Fit Final Model on All Data
    final_model = build_pipeline()
    final_model.fit(X, y)

    # 3. Recursive 8-Week Forecast
    last_date = clean_df[DATE_COLUMN].max()
    last_week_period = int(clean_df["Week_of_Period"].iloc[-1])
    req_history = clean_df[TARGET_COLUMN].astype(float).tolist()
    forecast_rows = []

    for i in range(1, FUTURE_WEEKS + 1):
        future_date = last_date + pd.Timedelta(weeks=i)
        future_x = pd.DataFrame([{
            "Week_of_Period": last_week_period + i,
            "In_Session": 1,
            "Midterm_Flag": 0,
            "Finals_Flag": 0,
            "Break_Flag": 0,
            "Prior_Week_Requests": req_history[-1],
            "Prior_4W_Avg": np.mean(req_history[-4:])
        }])[FEATURES]

        pred = max(0.0, float(final_model.predict(future_x)[0]))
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