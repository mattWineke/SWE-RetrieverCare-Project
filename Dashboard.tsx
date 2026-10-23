import React, { useState } from "react";
import { BarChart, BarLabels, Card, Modal, PieChart, StatBox } from "./components/ui";
import { COLORS, smallBtn } from "./components/uiConfig";
import { getDashboardData, RANGES, toCsv, totalWalkIns } from "./data/mockData";
import type { Range } from "./data/mockData";

// Text shown in each "More Info" pop-up.
const INFO: Record<string, string> = {
  walkins: "Number of students who visited, grouped by time of day.",
  screened: "Share of visiting students who completed a basic needs screening.",
  cases: "Share of opened cases that have been marked resolved.",
  swipe: "Save a Swipe: how many donated dining swipes are used, how many students are enrolled, and how many expire unused.",
};

const Dashboard: React.FC = () => {
  const [range, setRange] = useState<Range>("today"); // which tab is selected
  const [info, setInfo] = useState<string | null>(null); // which pop-up is open (null = none)
  const data = getDashboardData(range);

  // Downloads the numbers on screen as a .csv file.
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(range, data)], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `dashboard-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <h1 className="page-title">Retriever CARE Dashboard</h1>
      <p className="demo-banner">Synthetic UI preview — the dashboard figures are not connected to MySQL or FastAPI.</p>

      <div style={{ display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            style={{
              background: COLORS.dark, color: range === r.key ? COLORS.gold : "#fff",
              fontWeight: range === r.key ? 700 : 400, border: "none", borderRadius: 14, padding: "10px 30px", cursor: "pointer",
            }}
          >
            {r.label}
          </button>
        ))}
        <button onClick={exportCsv} style={{ ...smallBtn, marginLeft: "auto" }}>Export CSV</button>
      </div>

      <div className="dashboard-grid">
        <Card title="Student Walk-Ins" onMore={() => setInfo("walkins")} style={{ gridRow: "span 2", minHeight: 520 }}>
          <div style={{ color: "#555" }}>Total: {totalWalkIns(data)}</div>
          <BarChart bars={data.walkIns} />
          <BarLabels bars={data.walkIns} />
        </Card>

        <div className="dashboard-mini-grid">
          <Card title="Students Screened" onMore={() => setInfo("screened")} style={{ paddingBottom: 54 }}>
            <PieChart percent={data.screenedPercent} />
          </Card>
          <Card title="Cases Resolved" onMore={() => setInfo("cases")} style={{ paddingBottom: 54 }}>
            <PieChart percent={data.casesResolvedPercent} />
            <div style={{ position: "absolute", left: 18, bottom: 16, fontWeight: 600 }}>{data.casesStudents} students</div>
          </Card>
        </div>

        <Card title="Save a Swipe" onMore={() => setInfo("swipe")} style={{ paddingBottom: 54 }}>
          <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
            <StatBox label="Utilization" value={data.saveASwipe.utilization} />
            <StatBox label="Enrollment" value={data.saveASwipe.enrollment} />
            <StatBox label="Swipes Lost" value={data.saveASwipe.swipesLost} />
          </div>
        </Card>
      </div>

      {info && <Modal title="About this metric" onClose={() => setInfo(null)}>{INFO[info]}</Modal>}
    </div>
  );
};

export default Dashboard;
