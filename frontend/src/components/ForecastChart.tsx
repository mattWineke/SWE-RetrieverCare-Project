import React, { useState } from "react";

export interface HistoricalPoint {
  week_start: string;
  total_requests: number;
}

export interface ForecastPoint {
  date?: string;
  week_start?: string;
  predicted_requests: number;
  week_horizon?: number;
}

interface ForecastChartProps {
  historical?: HistoricalPoint[];
  forecast?: ForecastPoint[];
}

export const ForecastChart: React.FC<ForecastChartProps> = ({
  historical = [],
  forecast = [],
}) => {
  const [rangeFilter, setRangeFilter] = useState<"all" | "recent" | "forecast" | "custom">("all");
  const [startDateFilter, setStartDateFilter] = useState<string>("");
  const [endDateFilter, setEndDateFilter] = useState<string>("");
  const [colorTheme, setColorTheme] = useState<"default" | "umbc" | "emerald" | "purple">("default");

  const [hoveredPoint, setHoveredPoint] = useState<{
    date: string;
    value: number;
    type: "historical" | "forecast";
    x: number;
    y: number;
  } | null>(null);

  // Themes
  const themes = {
    default: { hist: "#3b82f6", fore: "#eab308", label: "Blue & Gold" },
    umbc: { hist: "#f59e0b", fore: "#ef4444", label: "UMBC Gold & Red" },
    emerald: { hist: "#10b981", fore: "#06b6d4", label: "Emerald & Cyan" },
    purple: { hist: "#8b5cf6", fore: "#ec4899", label: "Violet & Pink" },
  };

  const activeTheme = themes[colorTheme];

  // Default fallback data if empty arrays provided
  const defaultHistorical: HistoricalPoint[] = [
    { week_start: "2026-06-01", total_requests: 112 },
    { week_start: "2026-06-08", total_requests: 125 },
    { week_start: "2026-06-15", total_requests: 138 },
    { week_start: "2026-06-22", total_requests: 145 },
    { week_start: "2026-06-29", total_requests: 130 },
    { week_start: "2026-07-06", total_requests: 152 },
    { week_start: "2026-07-13", total_requests: 160 },
    { week_start: "2026-07-20", total_requests: 175 },
    { week_start: "2026-07-27", total_requests: 168 },
    { week_start: "2026-08-03", total_requests: 182 },
    { week_start: "2026-08-10", total_requests: 195 },
    { week_start: "2026-08-17", total_requests: 210 },
    { week_start: "2026-08-24", total_requests: 225 },
    { week_start: "2026-08-31", total_requests: 240 },
  ];

  const defaultForecast: ForecastPoint[] = [
    { date: "2026-09-07", predicted_requests: 248.5, week_horizon: 1 },
    { date: "2026-09-14", predicted_requests: 255.0, week_horizon: 2 },
    { date: "2026-09-21", predicted_requests: 262.3, week_horizon: 3 },
    { date: "2026-09-28", predicted_requests: 270.1, week_horizon: 4 },
    { date: "2026-10-05", predicted_requests: 278.4, week_horizon: 5 },
    { date: "2026-10-12", predicted_requests: 285.2, week_horizon: 6 },
    { date: "2026-10-19", predicted_requests: 291.0, week_horizon: 7 },
    { date: "2026-10-26", predicted_requests: 298.5, week_horizon: 8 },
  ];

  const actualHistorical = historical.length > 0 ? historical : defaultHistorical;
  const actualForecast = forecast.length > 0 ? forecast : defaultForecast;

  // Combine points for graphing
  const allPoints: Array<{
    date: string;
    value: number;
    type: "historical" | "forecast";
  }> = [];

  actualHistorical.forEach((h) => {
    allPoints.push({
      date: h.week_start,
      value: Number(h.total_requests) || 0,
      type: "historical",
    });
  });

  actualForecast.forEach((f) => {
    allPoints.push({
      date: f.date || f.week_start || "",
      value: Number(f.predicted_requests) || 0,
      type: "forecast",
    });
  });

  // Filtering Logic
  let combinedPoints = [...allPoints];

  if (rangeFilter === "recent") {
    const recentHist = actualHistorical.slice(-6);
    combinedPoints = [];
    recentHist.forEach((h) => combinedPoints.push({ date: h.week_start, value: Number(h.total_requests) || 0, type: "historical" }));
    actualForecast.forEach((f) => combinedPoints.push({ date: f.date || f.week_start || "", value: Number(f.predicted_requests) || 0, type: "forecast" }));
  } else if (rangeFilter === "forecast") {
    const recentHist = actualHistorical.slice(-2);
    combinedPoints = [];
    recentHist.forEach((h) => combinedPoints.push({ date: h.week_start, value: Number(h.total_requests) || 0, type: "historical" }));
    actualForecast.forEach((f) => combinedPoints.push({ date: f.date || f.week_start || "", value: Number(f.predicted_requests) || 0, type: "forecast" }));
  } else if (rangeFilter === "custom") {
    combinedPoints = allPoints.filter((pt) => {
      if (startDateFilter && pt.date < startDateFilter) return false;
      if (endDateFilter && pt.date > endDateFilter) return false;
      return true;
    });
  }

  if (combinedPoints.length === 0) {
    return (
      <div style={{ width: "100%", background: "#111827", borderRadius: "12px", padding: "20px", color: "#f3f4f6", textAlign: "center" }}>
        <p style={{ color: "#ef4444" }}>No data points match the selected date range.</p>
        <button
          onClick={() => {
            setRangeFilter("all");
            setStartDateFilter("");
            setEndDateFilter("");
          }}
          style={{ padding: "6px 14px", borderRadius: "6px", background: activeTheme.hist, color: "#fff", border: "none", cursor: "pointer", marginTop: "10px" }}
        >
          Reset Filter
        </button>
      </div>
    );
  }

  // SVG Chart Layout
  const width = 800;
  const height = 340;
  const padding = { top: 30, right: 30, bottom: 50, left: 60 };

  const maxVal = Math.max(...combinedPoints.map((p) => p.value), 10) * 1.15;
  const minVal = Math.max(0, Math.min(...combinedPoints.map((p) => p.value)) * 0.85);

  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const getX = (index: number) => {
    if (combinedPoints.length === 1) return padding.left + innerW / 2;
    return padding.left + (index / (combinedPoints.length - 1)) * innerW;
  };

  const getY = (val: number) => {
    const range = maxVal - minVal || 1;
    return height - padding.bottom - ((val - minVal) / range) * innerH;
  };

  const histIndices = combinedPoints
    .map((p, idx) => (p.type === "historical" ? idx : -1))
    .filter((i) => i !== -1);

  const foreIndices = combinedPoints
    .map((p, idx) => (p.type === "forecast" ? idx : -1))
    .filter((i) => i !== -1);

  let histPath = "";
  if (histIndices.length > 0) {
    histPath = histIndices.reduce((acc, i, listIdx) => {
      const x = getX(i);
      const y = getY(combinedPoints[i].value);
      return listIdx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, "");
  }

  let forePath = "";
  if (foreIndices.length > 0) {
    const startIdx = histIndices.length > 0 ? histIndices[histIndices.length - 1] : foreIndices[0];
    forePath = `M ${getX(startIdx)} ${getY(combinedPoints[startIdx].value)}`;
    foreIndices.forEach((i) => {
      const x = getX(i);
      const y = getY(combinedPoints[i].value);
      forePath += ` L ${x} ${y}`;
    });
  }

  const formatDateLabel = (dStr: string) => {
    if (!dStr) return "";
    const d = new Date(dStr + "T12:00:00");
    if (isNaN(d.getTime())) return dStr;
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <div style={{ width: "100%", background: "#1e1e1e", borderRadius: "12px", padding: "16px", color: "#f3f4f6" }}>
      {/* Upper Controls Bar: Legend & Theme Picker */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "0.85rem" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "3px", backgroundColor: activeTheme.hist, borderRadius: "2px" }} />
            Observed Actuals
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "3px", backgroundColor: activeTheme.fore, borderTop: `2px dashed ${activeTheme.fore}` }} />
            Poisson Forecast
          </span>
        </div>

        {/* Color Palette Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.8rem" }}>
          <label style={{ color: "#9ca3af" }}>🎨 Color Theme:</label>
          <select
            value={colorTheme}
            onChange={(e) => setColorTheme(e.target.value as any)}
            style={{
              padding: "4px 8px",
              borderRadius: "6px",
              border: "1px solid #374151",
              background: "#1f2937",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            <option value="default">Classic (Blue & Gold)</option>
            <option value="umbc">UMBC Pride (Gold & Red)</option>
            <option value="emerald">Emerald Impact (Green & Cyan)</option>
            <option value="purple">Vibrant (Violet & Pink)</option>
          </select>
        </div>
      </div>

      {/* Lower Controls Bar: Date Range Presets & Custom Date Picker */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px", background: "#1f2937", padding: "8px 12px", borderRadius: "8px" }}>
        {/* Preset Buttons */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => { setRangeFilter("all"); setStartDateFilter(""); setEndDateFilter(""); }}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #374151",
              background: rangeFilter === "all" ? activeTheme.hist : "#111827",
              color: "#fff",
              cursor: "pointer",
              fontSize: "0.8rem",
            }}
          >
            All Dates ({allPoints.length}W)
          </button>
          <button
            type="button"
            onClick={() => { setRangeFilter("recent"); setStartDateFilter(""); setEndDateFilter(""); }}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #374151",
              background: rangeFilter === "recent" ? activeTheme.hist : "#111827",
              color: "#fff",
              cursor: "pointer",
              fontSize: "0.8rem",
            }}
          >
            Recent + Forecast
          </button>
          <button
            type="button"
            onClick={() => { setRangeFilter("forecast"); setStartDateFilter(""); setEndDateFilter(""); }}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #374151",
              background: rangeFilter === "forecast" ? activeTheme.hist : "#111827",
              color: "#fff",
              cursor: "pointer",
              fontSize: "0.8rem",
            }}
          >
            Forecast Only (8W)
          </button>
        </div>

        {/* Custom Start / End Date Picker Inputs */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.8rem" }}>
          <span style={{ color: "#9ca3af" }}>📅 Select Range:</span>
          <input
            type="date"
            value={startDateFilter}
            onChange={(e) => {
              setStartDateFilter(e.target.value);
              setRangeFilter("custom");
            }}
            style={{ padding: "3px 6px", borderRadius: "4px", border: "1px solid #374151", background: "#111827", color: "#fff" }}
          />
          <span style={{ color: "#9ca3af" }}>to</span>
          <input
            type="date"
            value={endDateFilter}
            onChange={(e) => {
              setEndDateFilter(e.target.value);
              setRangeFilter("custom");
            }}
            style={{ padding: "3px 6px", borderRadius: "4px", border: "1px solid #374151", background: "#111827", color: "#fff" }}
          />
          {(startDateFilter || endDateFilter) && (
            <button
              type="button"
              onClick={() => {
                setStartDateFilter("");
                setEndDateFilter("");
                setRangeFilter("all");
              }}
              style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "0.8rem" }}
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* SVG Canvas */}
      <div style={{ position: "relative", width: "100%", overflowX: "auto" }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const yVal = minVal + pct * (maxVal - minVal);
            const yPos = getY(yVal);
            return (
              <g key={i}>
                <line x1={padding.left} y1={yPos} x2={width - padding.right} y2={yPos} stroke="#374151" strokeDasharray="3 3" opacity={0.5} />
                <text x={padding.left - 8} y={yPos + 4} fill="#9ca3af" fontSize="11" textAnchor="end">
                  {Math.round(yVal)}
                </text>
              </g>
            );
          })}

          {histPath && <path d={histPath} fill="none" stroke={activeTheme.hist} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          {forePath && <path d={forePath} fill="none" stroke={activeTheme.fore} strokeWidth="3" strokeDasharray="6 4" strokeLinecap="round" strokeLinejoin="round" />}

          {combinedPoints.map((pt, idx) => {
            const cx = getX(idx);
            const cy = getY(pt.value);
            const isFore = pt.type === "forecast";
            return (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="5"
                  fill={isFore ? activeTheme.fore : activeTheme.hist}
                  stroke="#111827"
                  strokeWidth="2"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredPoint({ date: pt.date, value: pt.value, type: pt.type, x: cx, y: cy })}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
                {(combinedPoints.length <= 16 || idx % Math.ceil(combinedPoints.length / 10) === 0 || idx === combinedPoints.length - 1) && (
                  <text x={cx} y={height - 15} fill={isFore ? activeTheme.fore : "#9ca3af"} fontSize="11" textAnchor="middle" fontWeight={isFore ? "bold" : "normal"}>
                    {formatDateLabel(pt.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoveredPoint && (
          <div
            style={{
              position: "absolute",
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100}%`,
              transform: "translate(-50%, -120%)",
              background: "#1f2937",
              border: `1px solid ${hoveredPoint.type === "forecast" ? activeTheme.fore : activeTheme.hist}`,
              padding: "6px 10px",
              borderRadius: "6px",
              fontSize: "0.8rem",
              color: "#fff",
              pointerEvents: "none",
              whiteSpace: "nowrap",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.5)",
              zIndex: 10,
            }}
          >
            <strong>{hoveredPoint.type === "forecast" ? "📈 Poisson Forecast" : "📊 Historical Actual"}</strong>
            <br />
            Date: {hoveredPoint.date}
            <br />
            Requests: <strong>{hoveredPoint.value.toFixed(1)}</strong>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForecastChart;
