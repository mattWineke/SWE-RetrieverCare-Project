"""Side-effect-free Retriever CARE Poisson demand forecasting service.

Expects the approved aggregate ``ML_Weekly`` worksheet as a pandas DataFrame.
No database, filesystem, plot, or FastAPI import is required. This module
preserves the legacy model's seven features, alpha=3, five ordered validation
folds, and recursive forecast (including its explicit default calendar assumption).
"""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.linear_model import PoissonRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import TimeSeriesSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = (
    "Week_of_Period",
    "In_Session",
    "Midterm_Flag",
    "Finals_Flag",
    "Break_Flag",
    "Prior_Week_Requests",
    "Prior_4W_Avg",
)
FLAGS = ("In_Session", "Midterm_Flag", "Finals_Flag", "Break_Flag")
DATE_COLUMN = "Week_Start"
TARGET_COLUMN = "Total_Requests"
ALPHA = 3.0
N_SPLITS = 5
DEFAULT_HORIZON = 8
MIN_HISTORY = 12  # With five folds, each validation fold has at least two weeks.
MAX_HORIZON = 52


def _model() -> Pipeline:
    return Pipeline([
        ("scaler", StandardScaler()),
        ("model", PoissonRegressor(alpha=ALPHA, max_iter=1000)),
    ])


def _clean_history(weekly_data: pd.DataFrame) -> tuple[pd.DataFrame, int]:
    if not isinstance(weekly_data, pd.DataFrame):
        raise TypeError("weekly_data must be a pandas DataFrame")
    required = (DATE_COLUMN, TARGET_COLUMN, *FEATURES)
    missing = sorted(set(required).difference(weekly_data.columns))
    if missing:
        raise ValueError("Missing required columns: " + ", ".join(missing))

    history = weekly_data.loc[:, required].copy()
    history[DATE_COLUMN] = pd.to_datetime(history[DATE_COLUMN], errors="coerce")
    for name in (*FEATURES, TARGET_COLUMN):
        history[name] = pd.to_numeric(history[name], errors="coerce")
    history = history.replace([np.inf, -np.inf], np.nan)
    history = history.dropna(subset=required).sort_values(DATE_COLUMN).reset_index(drop=True)
    excluded = len(weekly_data) - len(history)

    if len(history) < MIN_HISTORY:
        raise ValueError(
            f"Need at least {MIN_HISTORY} usable historical weeks for {N_SPLITS}-fold validation; "
            f"found {len(history)} (excluded {excluded} incomplete rows)"
        )
    if history[DATE_COLUMN].dt.normalize().duplicated().any():
        raise ValueError("Duplicate Week_Start dates in usable history")
    if (history[TARGET_COLUMN] < 0).any() or not (history[TARGET_COLUMN] % 1 == 0).all():
        raise ValueError("Total_Requests must be nonnegative whole-number counts")
    if not (history[TARGET_COLUMN] > 0).any():
        raise ValueError("At least one historical week must have positive Total_Requests")
    if (history["Week_of_Period"] < 1).any() or not (history["Week_of_Period"] % 1 == 0).all():
        raise ValueError("Week_of_Period must contain positive whole numbers")
    if (history[["Prior_Week_Requests", "Prior_4W_Avg"]] < 0).any().any():
        raise ValueError("Prior request features must be nonnegative")
    for flag in FLAGS:
        if not history[flag].isin((0, 1)).all():
            raise ValueError(f"{flag} must contain only 0 or 1")
    return history, excluded


def _prepare_calendar(
    future_calendar: pd.DataFrame | None, last_date: pd.Timestamp,
    last_week_of_period: int, horizon: int,
) -> tuple[list[dict[str, float]], str]:
    dates = [last_date + pd.Timedelta(weeks=i) for i in range(1, horizon + 1)]
    if future_calendar is None:
        return ([
            {"Week_of_Period": float(last_week_of_period + i),
             "In_Session": 1.0, "Midterm_Flag": 0.0,
             "Finals_Flag": 0.0, "Break_Flag": 0.0}
            for i in range(1, horizon + 1)
        ], "All future weeks assumed in session; period week number increases without reset")

    if not isinstance(future_calendar, pd.DataFrame):
        raise TypeError("future_calendar must be a pandas DataFrame")
    required = (DATE_COLUMN, "Week_of_Period", *FLAGS)
    missing = sorted(set(required).difference(future_calendar.columns))
    if missing:
        raise ValueError("Missing future calendar columns: " + ", ".join(missing))
    if len(future_calendar) != horizon:
        raise ValueError(f"future_calendar must contain exactly {horizon} rows")
    calendar = future_calendar.loc[:, required].copy()
    try:
        calendar[DATE_COLUMN] = pd.to_datetime(calendar[DATE_COLUMN], errors="raise")
        for feature in ("Week_of_Period", *FLAGS):
            calendar[feature] = pd.to_numeric(calendar[feature], errors="raise")
    except (TypeError, ValueError) as exc:
        raise ValueError("future_calendar contains invalid dates or numeric values") from exc
    if calendar.isna().any().any() or not list(calendar[DATE_COLUMN]) == dates:
        raise ValueError("future_calendar weeks must match the next consecutive forecast dates in order")
    period = calendar["Week_of_Period"]
    if not ((period >= 1) & (period % 1 == 0)).all():
        raise ValueError("future_calendar Week_of_Period must be a positive integer")
    for flag in FLAGS:
        if not calendar[flag].isin((0, 1)).all():
            raise ValueError(f"future_calendar {flag} must contain only 0 or 1")
    return calendar.loc[:, ("Week_of_Period", *FLAGS)].to_dict("records"), "Caller-provided future academic calendar"


def generate_forecast(
    weekly_data: pd.DataFrame,
    horizon: int = DEFAULT_HORIZON,
    *,
    future_calendar: pd.DataFrame | None = None,
) -> dict[str, Any]:
    """Train, validate, and forecast weekly request counts; return JSON-safe data.

    Validation uses five ordered TimeSeriesSplit folds. The final model fits all
    usable rows and recursively uses preceding *predictions* for future lag
    features. Missing/incomplete rows are excluded and counted; invalid
    complete values or insufficient history raise clear errors.

    By default, future periods assume a normal in-session week, mirroring the
    legacy script. Supply the next ``horizon`` dates plus period and flag fields
    through ``future_calendar`` to use actual academic-calendar information.
    """
    if isinstance(horizon, bool) or not isinstance(horizon, int) or not 1 <= horizon <= MAX_HORIZON:
        raise ValueError(f"horizon must be an integer between 1 and {MAX_HORIZON}")
    history, excluded = _clean_history(weekly_data)
    X, y = history.loc[:, FEATURES], history[TARGET_COLUMN]
    cv_predictions = np.full(len(history), np.nan, dtype=float)
    fold_metrics: list[dict[str, float | int]] = []

    for number, (train_idx, test_idx) in enumerate(TimeSeriesSplit(n_splits=N_SPLITS).split(X), 1):
        model = _model()
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        predicted = np.clip(model.predict(X.iloc[test_idx]), 0, None)
        cv_predictions[test_idx] = predicted
        actual = y.iloc[test_idx]
        fold_metrics.append({
            "fold": number,
            "mae": float(mean_absolute_error(actual, predicted)),
            "rmse": float(np.sqrt(mean_squared_error(actual, predicted))),
            "r2": float(r2_score(actual, predicted)),
        })

    valid = ~np.isnan(cv_predictions)
    actual_cv = y.to_numpy()[valid]
    predicted_cv = cv_predictions[valid]
    evaluation = {
        "folds": N_SPLITS,
        "mae": float(mean_absolute_error(actual_cv, predicted_cv)),
        "rmse": float(np.sqrt(mean_squared_error(actual_cv, predicted_cv))),
        "r2": float(r2_score(actual_cv, predicted_cv)),
        "fold_mae_std": float(np.std([item["mae"] for item in fold_metrics])),
        "fold_metrics": fold_metrics,
    }

    final = _model()
    final.fit(X, y)
    coefficients = {
        name: float(value) for name, value in zip(FEATURES, final.named_steps["model"].coef_)
    }
    last_date = history[DATE_COLUMN].iloc[-1]
    calendar_rows, assumption = _prepare_calendar(
        future_calendar, last_date, int(history["Week_of_Period"].iloc[-1]), horizon
    )
    request_history = history[TARGET_COLUMN].astype(float).tolist()
    predictions: list[dict[str, float | int | str]] = []
    for offset, calendar_row in enumerate(calendar_rows, 1):
        inputs = {
            **calendar_row,
            "Prior_Week_Requests": request_history[-1],
            "Prior_4W_Avg": float(np.mean(request_history[-4:])),
        }
        future_X = pd.DataFrame([inputs], columns=FEATURES)
        prediction = max(0.0, float(final.predict(future_X)[0]))
        request_history.append(prediction)
        predictions.append({
            "week_horizon": offset,
            "week_start": (last_date + pd.Timedelta(weeks=offset)).date().isoformat(),
            "predicted_requests": prediction,
        })

    historical_rows = [
        {
            "week_start": row[DATE_COLUMN].date().isoformat(),
            "actual_requests": int(row[TARGET_COLUMN]),
            "cv_predicted_requests": None if np.isnan(cv_predictions[index]) else float(cv_predictions[index]),
        }
        for index, row in history.iterrows()
    ]
    return {
        "status": "success",
        "model": "PoissonRegressor",
        "alpha": ALPHA,
        "forecast_horizon_weeks": horizon,
        "received_rows": int(len(weekly_data)),
        "usable_historical_weeks": int(len(history)),
        "excluded_incomplete_rows": int(excluded),
        "first_historical_week": history[DATE_COLUMN].iloc[0].date().isoformat(),
        "last_historical_week": last_date.date().isoformat(),
        "calendar_assumption": assumption,
        "validation": evaluation,
        "feature_coefficients": coefficients,
        "history": historical_rows,
        "predictions": predictions,
    }
