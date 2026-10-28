"""Generate evaluation and forecast visuals for the Retriever CARE Poisson model."""

from pathlib import Path
import warnings

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.linear_model import PoissonRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import TimeSeriesSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

PRIMARY_EXCEL_FILE = "retriever_care_data.xlsx"
FALLBACK_EXCEL_FILE = "Retriever_CARE_Synthetic_Prototype.xlsx"
SHEET_NAME = "ML_Weekly"
DATE_COLUMN = "Week_Start"
TARGET_COLUMN = "Total_Requests"
FUTURE_WEEKS = 8
N_SPLITS = 5
ALPHA = 3.0
OUTPUT_DIR = Path("visuals")

FEATURES = [
    "Week_of_Period",
    "In_Session",
    "Midterm_Flag",
    "Finals_Flag",
    "Break_Flag",
    "Prior_Week_Requests",
    "Prior_4W_Avg",
]

warnings.filterwarnings("ignore", message="Unknown extension is not supported")
warnings.filterwarnings("ignore", message="Conditional Formatting extension is not supported")


def build_model():
    return Pipeline([
        ("scaler", StandardScaler()),
        ("model", PoissonRegressor(alpha=ALPHA, max_iter=1000)),
    ])


def find_workbook():
    for name in (PRIMARY_EXCEL_FILE, FALLBACK_EXCEL_FILE):
        path = Path(name)
        if path.exists():
            return path
    raise FileNotFoundError(
        f"Could not find {PRIMARY_EXCEL_FILE!r} or {FALLBACK_EXCEL_FILE!r}."
    )


def load_data():
    df = pd.read_excel(find_workbook(), sheet_name=SHEET_NAME)
    df[DATE_COLUMN] = pd.to_datetime(df[DATE_COLUMN], errors="coerce")
    for column in FEATURES + [TARGET_COLUMN]:
        df[column] = pd.to_numeric(df[column], errors="coerce")
    return (
        df.dropna(subset=[DATE_COLUMN] + FEATURES + [TARGET_COLUMN])
        .sort_values(DATE_COLUMN)
        .reset_index(drop=True)
    )


def cross_validate(df):
    X = df[FEATURES]
    y = df[TARGET_COLUMN]
    cv_predictions = np.full(len(df), np.nan)
    fold_rows = []

    for fold, (train_idx, test_idx) in enumerate(
        TimeSeriesSplit(n_splits=N_SPLITS).split(X), start=1
    ):
        model = build_model()
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        predictions = np.clip(model.predict(X.iloc[test_idx]), 0, None)
        cv_predictions[test_idx] = predictions
        y_test = y.iloc[test_idx]
        fold_rows.append({
            "Fold": fold,
            "MAE": mean_absolute_error(y_test, predictions),
            "RMSE": np.sqrt(mean_squared_error(y_test, predictions)),
            "R2": r2_score(y_test, predictions),
        })

    valid = ~np.isnan(cv_predictions)
    actual = y.to_numpy()[valid]
    predicted = cv_predictions[valid]
    fold_metrics = pd.DataFrame(fold_rows)
    overall = {
        "MAE": mean_absolute_error(actual, predicted),
        "RMSE": np.sqrt(mean_squared_error(actual, predicted)),
        "R2": r2_score(actual, predicted),
        "Fold_MAE_Std_Dev": fold_metrics["MAE"].std(ddof=0),
    }
    return cv_predictions, fold_metrics, overall


def train_final_model(df):
    model = build_model()
    model.fit(df[FEATURES], df[TARGET_COLUMN])
    return model


def forecast_future(df, model):
    last_date = df[DATE_COLUMN].max()
    last_week_of_period = int(df["Week_of_Period"].iloc[-1])
    request_history = df[TARGET_COLUMN].astype(float).tolist()
    rows = []

    for i in range(1, FUTURE_WEEKS + 1):
        future_x = pd.DataFrame([{
            "Week_of_Period": last_week_of_period + i,
            "In_Session": 1,
            "Midterm_Flag": 0,
            "Finals_Flag": 0,
            "Break_Flag": 0,
            "Prior_Week_Requests": request_history[-1],
            "Prior_4W_Avg": np.mean(request_history[-4:]),
        }])[FEATURES]
        prediction = max(0, model.predict(future_x)[0])
        rows.append({
            DATE_COLUMN: last_date + pd.Timedelta(weeks=i),
            "Predicted_Requests": prediction,
        })
        request_history.append(prediction)

    return pd.DataFrame(rows)


def save_figure(fig, filename):
    fig.tight_layout()
    fig.savefig(OUTPUT_DIR / filename, dpi=180, bbox_inches="tight")
    plt.close(fig)


def create_visuals(df, cv_predictions, fold_metrics, overall, model, future_df):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    valid = ~np.isnan(cv_predictions)
    actual = df.loc[valid, TARGET_COLUMN].to_numpy()
    predicted = cv_predictions[valid]
    dates = df.loc[valid, DATE_COLUMN]

    # Actual vs predicted.
    fig, ax = plt.subplots(figsize=(8, 7))
    ax.scatter(actual, predicted, alpha=0.8)
    lo, hi = min(actual.min(), predicted.min()), max(actual.max(), predicted.max())
    ax.plot([lo, hi], [lo, hi], "--", linewidth=1.5, label="Perfect Prediction")
    ax.set(
        title=("Retriever CARE: Actual vs Cross-Validated Predictions\n"
               f"R² = {overall['R2']:.3f} | MAE = {overall['MAE']:.2f} | "
               f"RMSE = {overall['RMSE']:.2f}"),
        xlabel="Actual Weekly Requests",
        ylabel="Predicted Weekly Requests",
    )
    ax.legend()
    ax.grid(alpha=0.3)
    save_figure(fig, "actual_vs_cv_predicted.png")

    # Actual and cross-validated predictions over time.
    fig, ax = plt.subplots(figsize=(13, 7))
    ax.plot(df[DATE_COLUMN], df[TARGET_COLUMN], linewidth=1.5, label="Actual Requests")
    ax.scatter(dates, predicted, marker="x", s=55, label="Cross-Validated Predictions")
    ax.set(
        title="Retriever CARE: Actual Requests vs Cross-Validated Poisson Predictions",
        xlabel="Week",
        ylabel="Total Requests",
    )
    ax.legend()
    ax.grid(alpha=0.3)
    fig.autofmt_xdate()
    save_figure(fig, "actual_vs_cv_predictions_over_time.png")

    # Residuals.
    fig, ax = plt.subplots(figsize=(13, 7))
    ax.scatter(dates, actual - predicted, s=28, alpha=0.8)
    ax.axhline(0, linestyle="--", linewidth=1.5)
    ax.set(
        title="Retriever CARE: Cross-Validated Residuals Over Time",
        xlabel="Week",
        ylabel="Actual - Predicted Requests",
    )
    ax.grid(alpha=0.3)
    fig.autofmt_xdate()
    save_figure(fig, "cv_residuals_over_time.png")

    # Fold metrics.
    fig, ax = plt.subplots(figsize=(9, 6))
    ax.bar(fold_metrics["Fold"].astype(str), fold_metrics["MAE"])
    ax.set(
        title="Poisson Regression Cross-Validation: MAE by Fold",
        xlabel="Fold",
        ylabel="MAE",
    )
    ax.grid(axis="y", alpha=0.3)
    save_figure(fig, "cv_mae_by_fold.png")

    fig, ax = plt.subplots(figsize=(9, 6))
    ax.bar(fold_metrics["Fold"].astype(str), fold_metrics["R2"])
    ax.set(
        title="Poisson Regression Cross-Validation: R² by Fold",
        xlabel="Fold",
        ylabel="R²",
    )
    ax.grid(axis="y", alpha=0.3)
    save_figure(fig, "cv_r2_by_fold.png")

    # Standardized model coefficients.
    coefficients = pd.DataFrame({
        "Feature": FEATURES,
        "Coefficient": model.named_steps["model"].coef_,
    }).sort_values("Coefficient")
    fig, ax = plt.subplots(figsize=(10, 6.5))
    ax.barh(coefficients["Feature"], coefficients["Coefficient"])
    ax.axvline(0, linewidth=1)
    ax.set(
        title="Poisson Regression Feature Coefficients",
        xlabel="Coefficient",
        ylabel="Feature",
    )
    ax.grid(axis="x", alpha=0.3)
    save_figure(fig, "feature_coefficients.png")

    # Recent history + future forecast.
    recent = df.tail(30)
    fig, ax = plt.subplots(figsize=(13, 7))
    ax.plot(
        recent[DATE_COLUMN],
        recent[TARGET_COLUMN],
        marker="o",
        linewidth=1.5,
        label="Historical Requests",
    )
    ax.plot(
        future_df[DATE_COLUMN],
        future_df["Predicted_Requests"],
        marker="o",
        linestyle="--",
        linewidth=1.8,
        label="Poisson Forecast",
    )
    ax.axvline(
        df[DATE_COLUMN].max(),
        linestyle=":",
        linewidth=1.5,
        label="Forecast Begins",
    )
    ax.set(
        title="Retriever CARE: Recent History + 8-Week Forecast",
        xlabel="Week",
        ylabel="Requests",
    )
    ax.legend()
    ax.grid(alpha=0.3)
    fig.autofmt_xdate()
    save_figure(fig, "recent_history_plus_forecast.png")

    # Save data behind the visuals.
    pd.DataFrame({
        DATE_COLUMN: dates.to_numpy(),
        "Actual_Requests": actual,
        "Predicted_Requests": predicted,
        "Residual": actual - predicted,
    }).to_csv(OUTPUT_DIR / "cross_validated_predictions.csv", index=False)

    fold_metrics.to_csv(OUTPUT_DIR / "cv_fold_metrics.csv", index=False)

    pd.DataFrame([
        {"Usable_Historical_Weeks": len(df), **overall}
    ]).to_csv(OUTPUT_DIR / "overall_metrics.csv", index=False)

    coefficients.to_csv(OUTPUT_DIR / "feature_coefficients.csv", index=False)
    future_df.to_csv(OUTPUT_DIR / "future_predictions.csv", index=False)


def main():
    df = load_data()
    cv_predictions, fold_metrics, overall = cross_validate(df)
    model = train_final_model(df)
    future_df = forecast_future(df, model)
    create_visuals(df, cv_predictions, fold_metrics, overall, model, future_df)

    print(f"Usable historical weeks: {len(df)}")
    print(f"MAE:  {overall['MAE']:.2f}")
    print(f"RMSE: {overall['RMSE']:.2f}")
    print(f"R²:   {overall['R2']:.3f}")
    print(f"Visuals saved to: {OUTPUT_DIR.resolve()}")


if __name__ == "__main__":
    main()
