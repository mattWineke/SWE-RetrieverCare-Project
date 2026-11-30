"""Command-line smoke test for the reusable forecasting service."""

import argparse
import json
import warnings

import pandas as pd

from .forecast_service import generate_forecast


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Retriever CARE weekly Poisson forecast")
    parser.add_argument("--file", default="Retriever_CARE_Synthetic_Prototype.xlsx", help="Approved Excel workbook")
    parser.add_argument("--sheet", default="ML_Weekly", help="Source sheet name")
    parser.add_argument("--horizon", type=int, default=8, help="Future weeks, 1–52")
    parser.add_argument("--future-calendar", help="Optional CSV of forecast weeks and academic flags")
    args = parser.parse_args()
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="Unknown extension is not supported")
        warnings.filterwarnings("ignore", message="Conditional Formatting extension is not supported")
        history = pd.read_excel(args.file, sheet_name=args.sheet)
    calendar = pd.read_csv(args.future_calendar) if args.future_calendar else None
    result = generate_forecast(history, horizon=args.horizon, future_calendar=calendar)
    print(json.dumps(result, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
