"""Tests for standalone ML inference; does not use MySQL or FastAPI."""
import json
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from ml.forecast_service import FEATURES, generate_forecast


@pytest.fixture(scope="module")
def sample_weekly():
    workbook = Path(__file__).parents[1] / "Retriever_CARE_Synthetic_Prototype.xlsx"
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="Unknown extension is not supported")
        warnings.filterwarnings("ignore", message="Conditional Formatting extension is not supported")
        return pd.read_excel(workbook, sheet_name="ML_Weekly")


def test_actual_workbook_matches_legacy_model(sample_weekly):
    original = sample_weekly.copy(deep=True)
    result = generate_forecast(sample_weekly)
    assert result["status"] == "success"
    assert result["received_rows"] == 106
    assert result["usable_historical_weeks"] == 105
    assert result["excluded_incomplete_rows"] == 1
    assert result["alpha"] == 3.0
    assert result["forecast_horizon_weeks"] == 8
    assert result["last_historical_week"] == "2026-08-31"
    assert result["validation"]["folds"] == 5
    assert len(result["validation"]["fold_metrics"]) == 5
    assert result["validation"]["mae"] == pytest.approx(6.5648792, abs=0.03)
    assert result["validation"]["rmse"] == pytest.approx(9.5060845, abs=0.03)
    assert result["validation"]["r2"] == pytest.approx(0.82279775, abs=0.01)
    assert len(result["predictions"]) == 8
    assert result["predictions"][0]["week_start"] == "2026-09-07"
    assert result["predictions"][-1]["week_start"] == "2026-10-26"
    assert result["predictions"][0]["predicted_requests"] == pytest.approx(40.1656389, abs=0.12)
    assert result["predictions"][7]["predicted_requests"] == pytest.approx(52.6698642, abs=0.15)
    assert all(item["predicted_requests"] >= 0 for item in result["predictions"])
    assert len(result["history"]) == 105
    assert len(result["feature_coefficients"]) == len(FEATURES)
    json.dumps(result, allow_nan=False)  # Pure JSON types, no NumPy/timestamp objects or NaN.
    pd.testing.assert_frame_equal(sample_weekly, original)


def test_horizon_override(sample_weekly):
    result = generate_forecast(sample_weekly, horizon=2)
    assert [row["week_horizon"] for row in result["predictions"]] == [1, 2]
    assert result["forecast_horizon_weeks"] == 2


def test_explicit_future_calendar(sample_weekly):
    future = pd.DataFrame({
        "Week_Start": ["2026-09-07", "2026-09-14"],
        "Week_of_Period": [2, 3],
        "In_Session": [0, 0],
        "Midterm_Flag": [0, 0],
        "Finals_Flag": [0, 0],
        "Break_Flag": [1, 1],
    })
    supplied = generate_forecast(sample_weekly, horizon=2, future_calendar=future)
    default = generate_forecast(sample_weekly, horizon=2)
    assert supplied["calendar_assumption"] == "Caller-provided future academic calendar"
    assert supplied["predictions"][0]["predicted_requests"] != pytest.approx(
        default["predictions"][0]["predicted_requests"]
    )


@pytest.mark.parametrize("bad_horizon", [0, -1, 53, 2.5, "8", True])
def test_bad_horizon(sample_weekly, bad_horizon):
    with pytest.raises(ValueError, match="horizon"):
        generate_forecast(sample_weekly, horizon=bad_horizon)


def test_missing_column(sample_weekly):
    with pytest.raises(ValueError, match="Missing required columns.*Total_Requests"):
        generate_forecast(sample_weekly.drop(columns=["Total_Requests"]))


def test_bad_input_type():
    with pytest.raises(TypeError, match="DataFrame"):
        generate_forecast([1, 2, 3])


def test_too_few_rows(sample_weekly):
    with pytest.raises(ValueError, match="at least 12"):
        generate_forecast(sample_weekly.iloc[:10].copy())


def test_duplicate_week(sample_weekly):
    dup = pd.concat([sample_weekly, sample_weekly.iloc[[-1]]], ignore_index=True)
    with pytest.raises(ValueError, match="Duplicate Week_Start"):
        generate_forecast(dup)


def test_invalid_target_and_flags(sample_weekly):
    bad = sample_weekly.copy()
    bad.loc[bad.index[-1], "Total_Requests"] = -5
    with pytest.raises(ValueError, match="nonnegative"):
        generate_forecast(bad)
    bad = sample_weekly.copy()
    bad.loc[bad.index[-1], "In_Session"] = 2
    with pytest.raises(ValueError, match="In_Session"):
        generate_forecast(bad)


def test_bad_future_calendar(sample_weekly):
    bad = pd.DataFrame({
        "Week_Start": ["2026-09-14"], "Week_of_Period": [2], "In_Session": [1],
        "Midterm_Flag": [0], "Finals_Flag": [0], "Break_Flag": [0],
    })
    with pytest.raises(ValueError, match="next consecutive forecast dates"):
        generate_forecast(sample_weekly, horizon=1, future_calendar=bad)


def test_insufficient_complete_values_and_report_exclusions(sample_weekly):
    modified = sample_weekly.copy()
    modified.loc[modified.index[-1], "Prior_Week_Requests"] = np.nan
    result = generate_forecast(modified, horizon=1)
    assert result["excluded_incomplete_rows"] == 2
    assert result["usable_historical_weeks"] == 104
