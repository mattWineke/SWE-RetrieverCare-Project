import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, BarLabels, Card, Modal, PieChart, StatBox } from "./components/ui";
import { getDashboardData, RANGES, toCsv, totalWalkIns } from "./data/mockData";
import type { Range } from "./data/mockData";
import { useAuth } from "./auth/useAuth";
import PawMark from "./components/PawMark";
import { forecastPreview, averageForecast } from "./data/forecastPreview";
import StudentInfoPanel from "./components/StudentInfoPanel";
import WalkInBreakdown from "./components/WalkInBreakdown";
import ServiceDetailTable from "./components/ServiceDetailTable";
import { share } from "./data/insights";
import { TIER_NOTE } from "./data/access";

const INFO: Record<string, string> = {
  walkins: "Sample walk-in totals grouped by time of day.",
  screened: "Sample share of student visits completing a basic-needs screening.",
  cases: "Sample percentage of opened cases marked resolved.",
  swipe: "Sample utilization, enrollment, and unredeemed swipes from the Save a Swipe program."
};
const Dashboard: React.FC = () => {
  const [range, setRange] = useState<Range>("today");
  const [info, setInfo] = useState<string | null>(null);
  const { user } = useAuth();
  const data = getDashboardData(range);
  const rangeName = RANGES.find((item) => item.key === range)?.label ?? "Today";
  const role = user?.role;
  const detailed = role === "staff" || role === "admin"; // staff and admin get extra explanation
  const walkTotal = totalWalkIns(data);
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
            <small>{user ? TIER_NOTE[user.role] : "Workspace overview"}</small></div>
        </div>
      </header>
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
          {user?.role === "leader" ? (
            <p className="chart-caption">Time-of-day detail is available to staff and admin.</p>
          ) : (
            <><BarChart bars={data.walkIns} /><BarLabels bars={data.walkIns} />{role && <WalkInBreakdown bars={data.walkIns} role={role} />}</>
          )}
        </Card>
        <div className="dashboard-mini-grid">
          <Card title="Students Screened" onMore={() => setInfo("screened")}>
            <PieChart percent={data.screenedPercent} /><p className="chart-caption">Screenings completed</p>
            {detailed && <p className="chart-caption">About {share(walkTotal, data.screenedPercent)} of {walkTotal} visits ({data.screenedPercent}%) included a screening.</p>}
          </Card>
          <Card title="Cases Resolved" onMore={() => setInfo("cases")}>
            <PieChart percent={data.casesResolvedPercent} />
            <p className="chart-caption">{data.casesStudents} students with cases</p>
            {detailed && <p className="chart-caption">About {share(data.casesStudents, data.casesResolvedPercent)} of {data.casesStudents} cases resolved ({data.casesResolvedPercent}%).</p>}
          </Card>
        </div>
        <Card title="Save a Swipe" onMore={() => setInfo("swipe")}>
          <p className="section-intro">Making meals more accessible, one swipe at a time.</p>
          <div className="swipe-stats">
            <StatBox label="Utilization" value={data.saveASwipe.utilization} />
            <StatBox label="Enrollment" value={data.saveASwipe.enrollment} />
            <StatBox label="Swipes Lost" value={data.saveASwipe.swipesLost} />
          </div>
          {detailed && (
            <dl className="model-facts">
              <div><dt>Utilization</dt><dd>Share of donated swipes that were redeemed.</dd></div>
              <div><dt>Enrollment</dt><dd>Share of eligible students enrolled in the program.</dd></div>
              <div><dt>Swipes Lost</dt><dd>Share of swipes that expired unredeemed.</dd></div>
            </dl>
          )}
        </Card>
      </div>
      {/* Student info, shown at the level of detail this role is cleared for */}
      <ServiceDetailTable />
      <StudentInfoPanel />

      <section className="forecast-teaser" aria-label="Poisson model forecast preview">
        <div className="forecast-teaser-text">
          <p className="section-overline">YOUR FORECASTING MODEL</p>
          <h2>See what the numbers predict.</h2>
          <p>Explore your eight-week Poisson forecast, trained on synthetic history through
            August 31, 2026.</p>
          <Link className="forecast-teaser-link" to="/forecast">View demand forecast <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="forecast-teaser-stats">
          <div><span>8-WEEK AVERAGE</span><strong>{averageForecast.toFixed(1)}</strong><small>predicted requests/week</small></div>
          <div><span>MODEL VALIDATION</span><strong>{forecastPreview.r2.toFixed(3)}</strong><small>R² · synthetic data</small></div>
        </div>
      </section>
      <p className="dashboard-bottom-note">RETRIEVER CARE · CARING THROUGH DATA</p>
      {info && <Modal title="About this metric" onClose={() => setInfo(null)}>{INFO[info]}</Modal>}
    </div>
  );
};
export default Dashboard;
