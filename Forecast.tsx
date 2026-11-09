import React from "react";
import PawMark from "./components/PawMark";
import ForecastChart from "./components/ForecastChart";
import { averageForecast, forecastCsv, forecastPreview } from "./data/forecastPreview";

const formatWeek = (isoDate: string): string =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(isoDate + "T12:00:00"));

const Forecast: React.FC = () => {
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
          <p className="dashboard-overline"><PawMark /> RETRIEVER CARE / PLANNING AHEAD</p>
          <h1 className="page-title dashboard-title">Plan ahead<span>.</span><br />With data.</h1>
          <p className="dashboard-subtitle">
            See how many service requests we may receive each week over the next eight weeks.
          </p>
        </div>
        <div className="forecast-hero-badge"><small>REQUEST FORECAST</small><strong>8 weeks ahead</strong></div>
      </header>

      <div className="forecast-kpi-grid">
        <section className="forecast-kpi">
          <span>Weeks ahead</span>
          <strong>8 <small>weeks</small></strong>
          <p>How far ahead these estimates go</p>
        </section>
        <section className="forecast-kpi">
          <span>Expected requests each week</span>
          <strong>{Math.round(averageForecast)}</strong>
          <p>Average of the eight weekly estimates</p>
        </section>
        <section className="forecast-kpi">
          <span>Typical prediction error</span>
          <strong>{forecastPreview.mae.toFixed(1)} <small>requests</small></strong>
          <p>Average difference in past prediction tests</p>
        </section>
        <section className="forecast-kpi">
          <span>Past weeks analyzed</span>
          <strong>{forecastPreview.usable_weeks}</strong>
          <p>Weeks used to build and test the forecast</p>
        </section>
      </div>

      <section className="forecast-panel">
        <div className="forecast-section-header">
          <div>
            <p className="section-overline">PAST REQUESTS AND FUTURE ESTIMATES</p>
            <h2>Weekly request outlook</h2>
            <p>The solid black line shows recorded requests. The dashed gold line shows estimated future requests.</p>
            <p className="forecast-source">
              Example based on synthetic data, not a live forecast. Records through Aug 31, 2026;
              estimates for Sep 7–Oct 26, 2026.
            </p>
          </div>
          <button type="button" className="export-button" onClick={exportCsv}>
            <span aria-hidden="true">↓</span> Download forecast (CSV)
          </button>
        </div>
        <ForecastChart />
      </section>

      <div className="forecast-details-grid">
        <section className="forecast-panel">
          <div className="forecast-section-header">
            <div><p className="section-overline">NEXT EIGHT WEEKS</p><h2>Estimated weekly requests</h2></div>
          </div>
          <div className="table-scroll">
            <table className="data-table forecast-table">
              <thead><tr><th>Week</th><th>Week starting</th><th>Estimated requests</th></tr></thead>
              <tbody>
                {forecastPreview.predictions.map((week) => (
                  <tr key={week.week_start}>
                    <td>{week.week_horizon}</td>
                    <td>{formatWeek(week.week_start)}</td>
                    <td><strong>{Math.round(week.predicted_requests)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="forecast-disclaimer">
            Estimates are rounded to whole requests for easier reading. The CSV download keeps
            the more precise values.
          </p>
        </section>

        <section className="forecast-panel">
          <div className="forecast-section-header">
            <div>
              <p className="section-overline">UNDERSTANDING THE NUMBERS</p>
              <h2>How to read this forecast</h2>
              <p>Past request totals and the academic calendar help estimate future demand.
                These numbers are for planning, not guarantees.</p>
            </div>
          </div>
          <dl className="model-facts">
            <div><dt>Historical data used</dt><dd>{forecastPreview.usable_weeks} weeks</dd></div>
            <div><dt>Latest week in the data</dt><dd>{formatWeek(forecastPreview.trained_through)}</dd></div>
            <div><dt>Typical difference in past tests</dt><dd>{forecastPreview.mae.toFixed(1)} requests</dd></div>
            <div><dt>How it was tested</dt><dd>Predicted later weeks from earlier weeks</dd></div>
          </dl>
          <details className="model-method-details">
            <summary>What assumptions affect these estimates?</summary>
            <p>The forecast assumes classes are in session during every future week, with no
              midterms, finals, or breaks. It also assumes the academic period continues
              without restarting. Estimates may change if the school calendar is updated.</p>
          </details>
          <details className="model-method-details">
            <summary>Technical details and accuracy measures</summary>
            <dl className="model-facts">
              <div><dt>Statistical model</dt><dd>Poisson regression</dd></div>
              <div><dt>Regularization (alpha)</dt><dd>{forecastPreview.alpha.toFixed(1)}</dd></div>
              <div><dt>Testing method</dt><dd>{forecastPreview.folds} chronological folds</dd></div>
              <div><dt>Mean absolute error (MAE)</dt><dd>{forecastPreview.mae.toFixed(2)} requests</dd></div>
              <div><dt>Root mean squared error (RMSE)</dt><dd>{forecastPreview.rmse.toFixed(2)} requests</dd></div>
              <div><dt>R² score</dt><dd>{forecastPreview.r2.toFixed(3)}</dd></div>
            </dl>
            <p>MAE and RMSE measure differences between predictions and actual results (lower is
              better). R² summarizes how well predictions explain variation in the test data
              (higher is generally better).</p>
          </details>
        </section>
      </div>
    </div>
  );
};

export default Forecast;
