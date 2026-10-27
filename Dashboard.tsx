import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, BarLabels, Card, Modal, PieChart, StatBox } from "./components/ui";
import { getDashboardData, RANGES, toCsv, totalWalkIns } from "./data/mockData";
import type { Range } from "./data/mockData";
import { useAuth } from "./auth/useAuth";
import PawMark from "./components/PawMark";
import { forecastPreview, averageForecast } from "./data/forecastPreview";

const INFO: Record<string, string> = {
  walkins: "Demo values for visits by time of day; these are not derived from the SQL request data.",
  screened: "Demo percentage of screened students, not provided by the weekly SQL data.",
  cases: "Demo case-resolution rate, not provided by the weekly SQL data.",
  swipe: "Demo swipe-program metrics. A future approved data source is needed."
};
const Dashboard: React.FC = () => {
  const [range, setRange] = useState<Range>("today");
  const [info, setInfo] = useState<string | null>(null);
  const { user } = useAuth();
  const data = getDashboardData(range);
  const rangeName = RANGES.find((item) => item.key === range)?.label ?? "Today";
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(range, data)], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "retriever-care-ui-demo-" + range + ".csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-overline"><PawMark /> RETRIEVER CARE / BASIC NEEDS IMPACT</p>
          <h1 className="page-title dashboard-title">Your impact<span>.</span><br />At a glance.</h1>
          <p className="dashboard-subtitle">A clearer view of how our campus community is supported.</p>
        </div>
        <div className="viewer-tag"><span className="viewer-tag-icon"><PawMark /></span>
          <div><strong>{user?.role === "admin" ? "Admin" : user?.role === "leader" ? "Leader" : "Staff"} view</strong>
            <small>Demo workspace</small></div>
        </div>
      </header>
      <div className="demo-banner dashboard-demo-note" role="status">
        <strong>Demonstration only.</strong>
        <span>Service dashboard values are fabricated examples; they are not connected to MySQL or FastAPI.</span>
      </div>
      <div className="dashboard-toolbar">
        <div className="dashboard-toolbar-title"><span className="toolbar-dot" /> {rangeName} snapshot</div>
        <div className="dashboard-actions">
          <div className="range-tabs" role="group" aria-label="Dashboard time range">
            {RANGES.map((item) => (
              <button key={item.key} type="button"
                className={"range-tab" + (range === item.key ? " active" : "")}
                aria-pressed={range === item.key} onClick={() => setRange(item.key)}>{item.label}</button>
            ))}
          </div>
          <button type="button" className="export-button" onClick={exportCsv}>↓ Export CSV</button>
        </div>
      </div>
      <div className="dashboard-grid">
        <Card title="Student Walk-Ins" onMore={() => setInfo("walkins")} style={{ gridRow: "span 2" }}>
          <div className="chart-total"><div><span className="metric-kicker">TOTAL WALK-INS</span>
            <strong>{totalWalkIns(data)}</strong></div>
            <span className="chart-summary-note">Student visits · {rangeName.toLowerCase()}</span></div>
          <BarChart bars={data.walkIns} /><BarLabels bars={data.walkIns} />
          <p className="metric-footnote">Fictional sample values by time period</p>
        </Card>
        <div className="dashboard-mini-grid">
          <Card title="Students Screened" onMore={() => setInfo("screened")}>
            <PieChart percent={data.screenedPercent} /><p className="chart-caption">Screenings completed</p>
          </Card>
          <Card title="Cases Resolved" onMore={() => setInfo("cases")}>
            <PieChart percent={data.casesResolvedPercent} />
            <p className="chart-caption">{data.casesStudents} students with cases</p>
          </Card>
        </div>
        <Card title="Save a Swipe" onMore={() => setInfo("swipe")}>
          <p className="section-intro">Making meals more accessible, one swipe at a time.</p>
          <div className="swipe-stats">
            <StatBox label="Utilization" value={data.saveASwipe.utilization} />
            <StatBox label="Enrollment" value={data.saveASwipe.enrollment} />
            <StatBox label="Swipes Lost" value={data.saveASwipe.swipesLost} />
          </div>
        </Card>
      </div>
      <section className="forecast-teaser" aria-label="Poisson model forecast preview">
        <div className="forecast-teaser-text">
          <p className="section-overline">YOUR FORECASTING MODEL</p>
          <h2>See what the numbers predict.</h2>
          <p>Explore the eight-week Poisson forecast based on synthetic history through
            August 31, 2026. This is a saved model example, not a live forecast.</p>
          <Link className="forecast-teaser-link" to="/forecast">View demand forecast <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="forecast-teaser-stats">
          <div><span>8-WEEK AVERAGE</span><strong>{averageForecast.toFixed(1)}</strong><small>predicted requests/week</small></div>
          <div><span>MODEL VALIDATION</span><strong>{forecastPreview.r2.toFixed(3)}</strong><small>R² · synthetic data</small></div>
        </div>
      </section>
      <p className="dashboard-bottom-note">RETRIEVER CARE · CARING THROUGH DATA · PROTOTYPE</p>
      {info && <Modal title="About this metric" onClose={() => setInfo(null)}>{INFO[info]}</Modal>}
    </div>
  );
};
export default Dashboard;
