# SWE-RetrieverCare-Project
Retriever Care Essentials needs a reliable dashboard to localize all client/user data. This project will design a reliable UI/UX for the several departments involved, a backend data structure for spreadsheets and user data, and visuals to see contributions in real time. 


## Current Features

- Reads weekly Retriever CARE data from Excel
- Uses multiple academic-calendar and historical-demand features
- Trains a Poisson regression model
- Uses time-series cross-validation instead of random train/test splitting
- Reports:
  - Mean Absolute Error (MAE)
  - Root Mean Squared Error (RMSE)
  - R²
- Generates an 8-week demand forecast
- Displays historical and predicted demand using Matplotlib

## Machine Learning Features

The current model uses the following inputs:

- `Week_of_Period`
- `In_Session`
- `Midterm_Flag`
- `Finals_Flag`
- `Break_Flag`
- `Prior_Week_Requests`
- `Prior_4W_Avg`

The prediction target is:

- `Total_Requests`

## Current Model

After comparing several regression models, Poisson Regression produced the best overall cross-validation performance on the current dataset.

Current results:

| Metric | Result |
|---|---:|
| MAE | 6.90 requests |
| RMSE | 9.93 requests |
| R² | 0.807 |

The dataset used in this project is synthetic and does not contain real student records or personally identifiable information.

The machine learning results should therefore be treated as a proof of concept and should not be interpreted as validated performance on actual Retriever CARE usage data.

The project is designed so that aggregate or appropriately de-identified data could potentially be used in the future without requiring direct access to individual student records.
