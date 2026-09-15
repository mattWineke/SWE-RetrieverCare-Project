import warnings

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.linear_model import PoissonRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)


# --------------------------------------------------
# SETTINGS
# --------------------------------------------------

EXCEL_FILE = "retriever_care_data.xlsx"
SHEET_NAME = "ML_Weekly"

DATE_COLUMN = "Week_Start"
TARGET_COLUMN = "Total_Requests"

FUTURE_WEEKS = 8
N_SPLITS = 5

# Final regularization value
ALPHA = 3.0


# Hide harmless Excel formatting warnings
warnings.filterwarnings(
    "ignore",
    message="Unknown extension is not supported"
)

warnings.filterwarnings(
    "ignore",
    message="Conditional Formatting extension is not supported"
)


# --------------------------------------------------
# 1. LOAD DATA
# --------------------------------------------------

df = pd.read_excel(
    EXCEL_FILE,
    sheet_name=SHEET_NAME
)


# --------------------------------------------------
# 2. FEATURES
# --------------------------------------------------

features = [
    "Week_of_Period",
    "In_Session",
    "Midterm_Flag",
    "Finals_Flag",
    "Break_Flag",
    "Prior_Week_Requests",
    "Prior_4W_Avg"
]


# --------------------------------------------------
# 3. CLEAN DATA
# --------------------------------------------------

df[DATE_COLUMN] = pd.to_datetime(
    df[DATE_COLUMN],
    errors="coerce"
)

for column in features + [TARGET_COLUMN]:
    df[column] = pd.to_numeric(
        df[column],
        errors="coerce"
    )


df = df.dropna(
    subset=[DATE_COLUMN] + features + [TARGET_COLUMN]
)


df = df.sort_values(
    DATE_COLUMN
).reset_index(drop=True)


print(f"Usable historical weeks: {len(df)}")


# --------------------------------------------------
# 4. CREATE X AND Y
# --------------------------------------------------

X = df[features]
y = df[TARGET_COLUMN]


# --------------------------------------------------
# 5. TIME-SERIES CROSS-VALIDATION
# --------------------------------------------------

tscv = TimeSeriesSplit(
    n_splits=N_SPLITS
)


cv_predictions = np.full(
    len(df),
    np.nan
)

fold_maes = []

fold_number = 1


print()
print(
    f"POISSON REGRESSION CROSS-VALIDATION "
    f"(alpha = {ALPHA})"
)

print("------------------------------------")


for train_index, test_index in tscv.split(X):

    X_train = X.iloc[train_index]
    y_train = y.iloc[train_index]

    X_test = X.iloc[test_index]
    y_test = y.iloc[test_index]


    # --------------------------------------------------
    # BUILD MODEL
    # --------------------------------------------------

    model = Pipeline([
        (
            "scaler",
            StandardScaler()
        ),
        (
            "model",
            PoissonRegressor(
                alpha=ALPHA,
                max_iter=1000
            )
        )
    ])


    # --------------------------------------------------
    # TRAIN
    # --------------------------------------------------

    model.fit(
        X_train,
        y_train
    )


    # --------------------------------------------------
    # PREDICT
    # --------------------------------------------------

    predictions = model.predict(
        X_test
    )


    predictions = np.clip(
        predictions,
        0,
        None
    )


    cv_predictions[
        test_index
    ] = predictions


    # --------------------------------------------------
    # METRICS
    # --------------------------------------------------

    mae = mean_absolute_error(
        y_test,
        predictions
    )


    rmse = np.sqrt(
        mean_squared_error(
            y_test,
            predictions
        )
    )


    r2 = r2_score(
        y_test,
        predictions
    )


    fold_maes.append(mae)


    print(
        f"Fold {fold_number}: "
        f"MAE = {mae:.2f}, "
        f"RMSE = {rmse:.2f}, "
        f"R² = {r2:.3f}"
    )


    fold_number += 1


# --------------------------------------------------
# 6. OVERALL CROSS-VALIDATION RESULTS
# --------------------------------------------------

valid_mask = ~np.isnan(
    cv_predictions
)


actual_cv = y.to_numpy()[
    valid_mask
]


predicted_cv = cv_predictions[
    valid_mask
]


overall_mae = mean_absolute_error(
    actual_cv,
    predicted_cv
)


overall_rmse = np.sqrt(
    mean_squared_error(
        actual_cv,
        predicted_cv
    )
)


overall_r2 = r2_score(
    actual_cv,
    predicted_cv
)


fold_mae_std = np.std(
    fold_maes
)


print()
print("OVERALL RESULTS")
print("------------------------------------")

print(
    f"MAE:              "
    f"{overall_mae:.2f} requests"
)

print(
    f"RMSE:             "
    f"{overall_rmse:.2f} requests"
)

print(
    f"R²:               "
    f"{overall_r2:.3f}"
)

print(
    f"Fold MAE Std Dev: "
    f"{fold_mae_std:.2f}"
)


# --------------------------------------------------
# 7. TRAIN FINAL MODEL ON ALL HISTORICAL DATA
# --------------------------------------------------

model = Pipeline([
    (
        "scaler",
        StandardScaler()
    ),
    (
        "model",
        PoissonRegressor(
            alpha=ALPHA,
            max_iter=1000
        )
    )
])


model.fit(
    X,
    y
)


# --------------------------------------------------
# 8. DISPLAY FEATURE COEFFICIENTS
# --------------------------------------------------

poisson_model = model.named_steps[
    "model"
]


print()
print("FEATURE COEFFICIENTS")
print("------------------------------------")


for feature, coefficient in zip(
    features,
    poisson_model.coef_
):

    print(
        f"{feature:22s}: "
        f"{coefficient:.3f}"
    )


# --------------------------------------------------
# 9. PREPARE FUTURE FORECAST
# --------------------------------------------------

last_date = df[
    DATE_COLUMN
].max()


request_history = (
    df[TARGET_COLUMN]
    .astype(float)
    .tolist()
)


last_week_of_period = int(
    df[
        "Week_of_Period"
    ].iloc[-1]
)


future_rows = []


# --------------------------------------------------
# 10. FORECAST FUTURE WEEKS
# --------------------------------------------------

for i in range(
    1,
    FUTURE_WEEKS + 1
):

    # ----------------------------------------------
    # FUTURE DATE
    # ----------------------------------------------

    future_date = (
        last_date
        + pd.Timedelta(
            weeks=i
        )
    )


    # ----------------------------------------------
    # WEEK OF PERIOD
    # ----------------------------------------------

    week_of_period = (
        last_week_of_period
        + i
    )


    # ----------------------------------------------
    # FUTURE CALENDAR ASSUMPTIONS
    # ----------------------------------------------
    #
    # For now, these assume each future week
    # is a normal in-session week.

    in_session = 1
    midterm_flag = 0
    finals_flag = 0
    break_flag = 0


    # ----------------------------------------------
    # HISTORICAL / LAG FEATURES
    # ----------------------------------------------

    prior_week_requests = (
        request_history[-1]
    )


    prior_4w_avg = np.mean(
        request_history[-4:]
    )


    # ----------------------------------------------
    # BUILD FUTURE INPUT
    # ----------------------------------------------

    future_X = pd.DataFrame([{

        "Week_of_Period":
            week_of_period,

        "In_Session":
            in_session,

        "Midterm_Flag":
            midterm_flag,

        "Finals_Flag":
            finals_flag,

        "Break_Flag":
            break_flag,

        "Prior_Week_Requests":
            prior_week_requests,

        "Prior_4W_Avg":
            prior_4w_avg

    }])


    future_X = future_X[
        features
    ]


    # ----------------------------------------------
    # PREDICT
    # ----------------------------------------------

    predicted_requests = (
        model.predict(
            future_X
        )[0]
    )


    predicted_requests = max(
        0,
        predicted_requests
    )


    # ----------------------------------------------
    # SAVE RESULT
    # ----------------------------------------------

    future_rows.append({

        DATE_COLUMN:
            future_date,

        "Predicted_Requests":
            predicted_requests

    })


    # The current prediction becomes part of
    # the history for the next future week.
    request_history.append(
        predicted_requests
    )


# --------------------------------------------------
# 11. CREATE FUTURE DATAFRAME
# --------------------------------------------------

future_df = pd.DataFrame(
    future_rows
)


print()
print("FUTURE PREDICTIONS")
print("------------------------------------")


print(
    future_df.to_string(

        index=False,

        formatters={

            "Predicted_Requests":
                lambda x: f"{x:.2f}"
        }
    )
)


# --------------------------------------------------
# 12. GRAPH RESULTS
# --------------------------------------------------

plt.figure(
    figsize=(13, 7)
)


# Actual historical requests
plt.plot(

    df[
        DATE_COLUMN
    ].to_numpy(),

    df[
        TARGET_COLUMN
    ].to_numpy(),

    marker="o",

    label="Actual Requests"
)


# Cross-validation predictions
plt.scatter(

    df.loc[
        valid_mask,
        DATE_COLUMN
    ].to_numpy(),

    cv_predictions[
        valid_mask
    ],

    marker="x",

    s=70,

    label="Poisson Test Predictions"
)


# Future forecast
plt.plot(

    future_df[
        DATE_COLUMN
    ].to_numpy(),

    future_df[
        "Predicted_Requests"
    ].to_numpy(),

    marker="o",

    linestyle="--",

    label="Future Forecast"
)


# Mark where future forecasting starts
plt.axvline(

    x=last_date,

    linestyle=":",

    label="Forecast Begins"
)


# --------------------------------------------------
# GRAPH SETTINGS
# --------------------------------------------------

plt.title(
    "Retriever CARE Weekly Request Forecast\n"
    f"Poisson Regression - alpha = {ALPHA}"
)

plt.xlabel(
    "Week"
)

plt.ylabel(
    "Total Requests"
)

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.xticks(
    rotation=45
)

plt.tight_layout()

plt.show()