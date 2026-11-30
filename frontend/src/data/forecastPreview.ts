/**
 * Archived, real Poisson regression model outputs on the synthetic ML_Weekly
 * workbook. NOT live data or a current forecast. Training ends 2026-08-31.
 * Reproduced independently with StandardScaler, PoissonRegressor(alpha=3),
 * five TimeSeriesSplit folds, and eight recursive prediction weeks.
 * Assumes in-session future weeks without midterms, finals, or breaks.
 */
export type ForecastWeek = { week_start: string; requests: number };
export type PredictionWeek = { week_start: string; predicted_requests: number; week_horizon: number };
export const forecastPreview = {
  source: "Retriever_CARE_Synthetic_Prototype.xlsx / ML_Weekly",
  trained_through: "2026-08-31",
  received_weeks: 106,
  usable_weeks: 105,
  model: "Poisson regression",
  alpha: 3.0, folds: 5,
  mae: 6.5648792126, rmse: 9.5060844824, r2: 0.8227977505,
  historical: [
    { week_start: "2026-07-13", requests: 17 },
    { week_start: "2026-07-20", requests: 17 },
    { week_start: "2026-07-27", requests: 18 },
    { week_start: "2026-08-03", requests: 26 },
    { week_start: "2026-08-10", requests: 15 },
    { week_start: "2026-08-17", requests: 18 },
    { week_start: "2026-08-24", requests: 9 },
    { week_start: "2026-08-31", requests: 3 }
  ] satisfies ForecastWeek[],
  predictions: [
    { week_horizon: 1, week_start: "2026-09-07", predicted_requests: 40.1656 },
    { week_horizon: 2, week_start: "2026-09-14", predicted_requests: 47.4356 },
    { week_horizon: 3, week_start: "2026-09-21", predicted_requests: 49.3992 },
    { week_horizon: 4, week_start: "2026-09-28", predicted_requests: 50.3747 },
    { week_horizon: 5, week_start: "2026-10-05", predicted_requests: 51.2015 },
    { week_horizon: 6, week_start: "2026-10-12", predicted_requests: 51.7651 },
    { week_horizon: 7, week_start: "2026-10-19", predicted_requests: 52.2313 },
    { week_horizon: 8, week_start: "2026-10-26", predicted_requests: 52.6699 }
  ] satisfies PredictionWeek[]
};
export const averageForecast = forecastPreview.predictions.reduce(
  (total, item) => total + item.predicted_requests, 0
) / forecastPreview.predictions.length;
export const forecastCsv = (): string => [
  '"ARCHIVED SYNTHETIC MODEL OUTPUT - NOT LIVE"',
  '"Algorithm","Poisson regression"',
  '"Training ends","2026-08-31"',
  '"Week","Date","Predicted requests"',
  ...forecastPreview.predictions.map((item) =>
    [item.week_horizon, item.week_start, item.predicted_requests.toFixed(2)]
      .map((field) => '"' + field + '"').join(","))
].join("\r\n") + "\r\n";
