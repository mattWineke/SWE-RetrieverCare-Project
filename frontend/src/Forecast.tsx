import React, { useState, useEffect } from "react";
import PawMark from "./components/PawMark";
import ForecastChart from "./components/ForecastChart";
import { forecastCsv, forecastPreview } from "./data/forecastPreview";

const formatWeek = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(isoDate + "T12:00:00"));

const Forecast: React.FC = () => {
  {/*Lewis was here*/}
  // Live FastAPI Backend States
  const [predictions, setPredictions] = useState<any[]>(forecastPreview.predictions);
  const [metrics, setMetrics] = useState<any>({
    mae: forecastPreview.mae,
    r2: forecastPreview.r2,
    rmse: forecastPreview.rmse,
    usable_weeks: forecastPreview.usable_weeks
  });
  const [isLiveBackend, setIsLiveBackend] = useState<boolean>(false);

  useEffect(() => {
    const fetchLiveForecast = async () => {
      try {
        const [forecastRes, metricsRes] = await Promise.all([
          fetch("http://127.0.0.1:8000/api/forecast"),
          fetch("http://127.0.0.1:8000/api/metrics")
        ]);

        if (forecastRes.ok && metricsRes.ok) {
          const forecastData = await forecastRes.json();
          const metricsData = await metricsRes.json();

          if (forecastData.predictions) {
            setPredictions(forecastData.predictions);
          }
          if (metricsData.metrics) {
            setMetrics(metricsData.metrics);
          }
          setIsLiveBackend(true);
        }
      } catch (err) {
        console.warn("FastAPI backend offline or no dataset uploaded yet. Using static fallback.", err);
      }
    };

    fetchLiveForecast();
  }, []);

  const avgPrediction = predictions.length > 0
    ? predictions.reduce((acc, curr) => acc + (Number(curr.predicted_requests) || 0), 0) / predictions.length
    : 0;

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([forecastCsv()], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "retriever-care-synthetic-poisson-forecast.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="forecast-page">
      <header className="forecast-hero">
        <div>
          <p className="dashboard-overline"><PawMark /> RETRIEVER CARE / DEMAND PLANNING</p>
          <h1 className="page-title dashboard-title">Plan ahead<span>.</span><br />With data.</h1>
          <p className="dashboard-subtitle">
              Eight weeks of modeled requests, built to support thoughtful resource planning.
              {isLiveBackend && (
                <span style={{ color: "#4CAF50", fontWeight: "bold", marginLeft: "12px" }}>
                  ● Connected to Live FastAPI Engine
                </span>
              )}
          </p>
        </div>
        <div className="forecast-hero-badge"><small>POISSON REGRESSION</small><strong>α = 3.0</strong></div>
      </header>
      <div className="forecast-kpi-grid">
        <section className="forecast-kpi">
          <span>Forecast horizon</span>
          <strong>8 <small>weeks</small></strong>
          <p>Weekly total requests</p>
        </section>
        <section className="forecast-kpi">
          <span>Average prediction</span>
          <strong>{avgPrediction.toFixed(1)}</strong>
          <p>Requests per forecast week</p>
        </section>
        <section className="forecast-kpi">
          <span>Validation MAE</span>
          <strong>{Number(metrics.mae).toFixed(2)}</strong>
          <p>Requests · five time-ordered folds</p>
        </section>
        <section className="forecast-kpi">
          <span>Validation R²</span>
          <strong>{Number(metrics.r2).toFixed(3)}</strong>
          <p>{isLiveBackend ? "Calculated from uploaded CSV dataset" : "Based on synthetic test data"}</p>
        </section>
      </div>
      <section className="forecast-panel">
        <div className="forecast-section-header">
          <div>
            <p className="section-overline">HISTORICAL ACTUALS + MODEL OUTPUT</p>
            <h2>Weekly demand outlook</h2>
            <p>Solid black shows observed counts; dashed gold shows the recursive Poisson forecast.</p>
            <p className="forecast-source">Synthetic model snapshot · Training through Aug 31, 2026 · Forecast Sep 7–Oct 26, 2026</p>
          </div>
          <button type="button" className="export-button" onClick={exportCsv}>
            <span aria-hidden="true">↓</span> Export forecast CSV
          </button>
        </div>
        <ForecastChart />
      </section>
      <div className="forecast-details-grid">
        <section className="forecast-panel">
          <div className="forecast-section-header">
            <div><p className="section-overline">EIGHT-WEEK FORECAST</p><h2>Predicted requests</h2></div>
          </div>
          <div className="table-scroll">
            <table className="data-table forecast-table">
              <thead><tr><th>Week</th><th>Starting</th><th>Requests (estimated)</th></tr></thead>
              <tbody>
                {predictions.map((week: any, idx: number) => (
                  <tr key={week.date || week.week_start || idx}>
                    <td>{week.week_horizon || idx + 1}</td>
                    <td>{formatWeek(week.date || week.week_start)}</td>
                    <td><strong>{Number(week.predicted_requests).toFixed(1)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="forecast-disclaimer">Decimal predictions are estimates, not observed integer request counts.</p>
        </section>
        <section className="forecast-panel">
          <div className="forecast-section-header">
            <div><p className="section-overline">MODEL TRANSPARENCY</p><h2>How this works</h2></div>
          </div>
          <dl className="model-facts">
            <div><dt>Model</dt><dd>Poisson regression</dd></div>
            <div><dt>Regularization strength</dt><dd>α = {forecastPreview.alpha.toFixed(1)}</dd></div>
            <div><dt>Historical weeks used</dt><dd>{forecastPreview.usable_weeks} of {forecastPreview.received_weeks}</dd></div>
            <div><dt>Validation</dt><dd>{forecastPreview.folds} time-ordered folds</dd></div>
            <div><dt>RMSE</dt><dd>{forecastPreview.rmse.toFixed(2)} requests</dd></div>
            <div><dt>Training data through</dt><dd>{formatWeek(forecastPreview.trained_through)}</dd></div>
          </dl>
          <details className="model-method-details">
            <summary>Model assumptions</summary>
            <p>Predictions use recursive request lags and assume each forecast week is in session,
              with no midterms, finals, or breaks. The week-of-period continues increasing
              without a semester reset. An updated academic calendar may change these estimates.</p>
          </details>
        </section>
      </div>
    </div>
  );
};
export default Forecast;
