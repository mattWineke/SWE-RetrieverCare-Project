# Retriever CARE Demand Forecasting

Retriever CARE Essentials is a UMBC campus resource that supports students with essential needs. This project is building a software system to help organize Retriever CARE data and provide useful visualizations and forecasting tools for staff.

The machine-learning portion of the project focuses on forecasting **weekly Retriever CARE request volume** from academic-calendar information and recent demand history.

> **Project status:** In development. The current machine-learning model and results are a proof of concept built with privacy-safe synthetic data.

## Machine Learning Overview

The current forecasting model uses **Poisson Regression** with L2 regularization and a time-aware validation strategy.

Key design choices:

- `PoissonRegressor` for non-negative count-style demand forecasting
- `StandardScaler` to normalize model inputs
- `TimeSeriesSplit` with 5 folds so training data always occurs before test data
- Recursive lag features for multi-week future forecasting
- 8-week future demand forecast
- Cross-validated predictions for realistic model evaluation
- Separate visualization script for model analysis and portfolio-ready charts

Current model settings:

| Setting | Value |
|---|---:|
| Model | Poisson Regression |
| Regularization alpha | 3.0 |
| Cross-validation | 5-fold `TimeSeriesSplit` |
| Usable historical weeks | 105 |
| Forecast horizon | 8 weeks |

## Current Model Performance

Current cross-validation results:

| Metric | Result |
|---|---:|
| MAE | **6.56 requests** |
| RMSE | **9.51 requests** |
| R² | **0.823** |
| Fold MAE standard deviation | **2.23** |

Fold-by-fold performance:

| Fold | MAE | RMSE | R² |
|---:|---:|---:|---:|
| 1 | 10.19 | 12.52 | 0.371 |
| 2 | 3.41 | 4.09 | 0.891 |
| 3 | 7.40 | 9.78 | 0.819 |
| 4 | 5.54 | 6.98 | 0.825 |
| 5 | 6.29 | 11.57 | 0.394 |

The variation between folds is expected in a time-series setting because each fold represents a different historical period and demand pattern.

## Model Features

The model currently uses the following inputs:

- `Week_of_Period`
- `In_Session`
- `Midterm_Flag`
- `Finals_Flag`
- `Break_Flag`
- `Prior_Week_Requests`
- `Prior_4W_Avg`

Prediction target:

- `Total_Requests`

The lag features allow the model to use recent demand behavior while the academic-calendar features provide context about where each week falls within the semester.

## Repository Files

```text
SWE-RetrieverCare-Project/
├── README.md
├── Retriever_CARE_Synthetic_Prototype.xlsx
├── retriever_care_ML_model.py
└── retriever_care_visualizations.py
```

### `retriever_care_ML_model.py`

The main machine-learning script:

- loads and cleans weekly Retriever CARE data
- trains the Poisson regression model
- performs 5-fold time-series cross-validation
- calculates MAE, RMSE, and R²
- trains the final model on all available historical data
- displays feature coefficients
- generates an 8-week recursive forecast
- plots historical requests, held-out test predictions, and future forecasts

### `retriever_care_visualizations.py`

Generates reusable model-analysis visuals and supporting CSV files.

Running the script creates a `visuals/` directory containing:

```text
visuals/
├── actual_vs_cv_predicted.png
├── actual_vs_cv_predictions_over_time.png
├── cv_residuals_over_time.png
├── cv_mae_by_fold.png
├── cv_r2_by_fold.png
├── feature_coefficients.png
├── recent_history_plus_forecast.png
├── cross_validated_predictions.csv
├── cv_fold_metrics.csv
├── overall_metrics.csv
├── feature_coefficients.csv
└── future_predictions.csv
```

These visuals are useful for evaluating model behavior, communicating results, and presenting the project in a portfolio.

## Running the Project

### Requirements

The ML scripts use:

- Python
- pandas
- NumPy
- scikit-learn
- Matplotlib
- openpyxl

Install the required Python packages with:

```bash
pip install pandas numpy scikit-learn matplotlib openpyxl
```

### Generate Model Visuals

From the repository directory:

```bash
python retriever_care_visualizations.py
```

The visualization script will use either:

- `retriever_care_data.xlsx`, or
- `Retriever_CARE_Synthetic_Prototype.xlsx`

and will write the generated outputs to the `visuals/` directory.

### Run the Main ML Model

The current ML model expects:

```text
retriever_care_data.xlsx
```

If using the included synthetic prototype workbook, either rename it to `retriever_care_data.xlsx` or update the `EXCEL_FILE` setting at the top of `retriever_care_ML_model.py`.

Then run:

```bash
python retriever_care_ML_model.py
```

## Forecasting Approach

For each future week, the model constructs the next feature row using:

1. the next `Week_of_Period`
2. academic-calendar flags
3. the previous week's request count
4. the average of the previous four weeks

The newly predicted request count is then added to the request history and used when forecasting the following week. This allows the model to generate a recursive multi-week forecast.

The current future-calendar logic assumes upcoming forecast weeks are normal in-session weeks unless the script is updated with known midterm, finals, or break dates.

## Data Privacy

The dataset currently stored in this repository is **synthetic** and does not contain real student records or personally identifiable information.

Current performance should therefore be interpreted as **proof-of-concept model performance**, not as validated performance on actual Retriever CARE usage data.

The project is intended to work with aggregate or appropriately de-identified data rather than exposing individual student information.

## Current Development Goals

The machine-learning portion is continuing to evolve. Current areas of work include:

- improving forecast accuracy and stability across time periods
- evaluating feature usefulness
- improving future academic-calendar handling
- expanding model visualizations
- comparing predicted demand with actual demand as additional data becomes available
- integrating forecasting output into the broader Retriever CARE application

## Technologies

- Python
- pandas
- NumPy
- scikit-learn
- Matplotlib
- Excel / openpyxl
- Git / GitHub
