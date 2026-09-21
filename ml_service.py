import pandas as pd
#   dummy file and function for API to test w


def generate_poisson_forecast(df: pd.DataFrame):
    """
    Temporary mock ML function for Sprint 1 API testing.
    Will be replaced when the ML model file is integrated.
    """
    return {
        "status": "success",
        "rows_processed": len(df),
        "predictions": [
            {"week_horizon": 1, "predicted_requests": 14.5},
            {"week_horizon": 2, "predicted_requests": 16.8},
            {"week_horizon": 3, "predicted_requests": 15.2},
        ]
    }