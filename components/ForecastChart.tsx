import React from "react";
import { forecastPreview } from "../data/forecastPreview";
const W = 920, H = 280, left = 50, right = 20, top = 17, bottom = 230, max = 65;
const history = forecastPreview.historical;
const predictions = forecastPreview.predictions;
const rows = [...history, ...predictions];
const x = (index: number): number => left + index * (W - left - right) / (rows.length - 1);
const y = (value: number): number => bottom - value / max * (bottom - top);
const actual = history.map((r, i) => x(i) + "," + y(r.requests)).join(" ");
const future = [
  x(history.length - 1) + "," + y(history[history.length - 1].requests),
  ...predictions.map((r, i) => x(history.length + i) + "," + y(r.predicted_requests))
].join(" ");
const split = (x(7) + x(8)) / 2;
const ForecastChart: React.FC = () => (
  <div className="forecast-chart">
    <div className="chart-legend" aria-hidden="true">
      <span><i className="legend-actual" /> Recorded requests</span>
      <span><i className="legend-forecast" /> Estimated future requests</span>
    </div>
    <svg viewBox={"0 0 " + W + " " + H} role="img"
      aria-label="Solid black line: recorded weekly requests through August 31, 2026. Dashed gold line: estimated weekly requests for the next eight weeks.">
      <rect x={split} y={top} width={W - right - split} height={bottom - top}
        fill="#fff1c9" opacity=".7" />
      {[0, 20, 40, 60].map((tick) => (
        <g key={tick}>
          <line x1={left} y1={y(tick)} x2={W - right} y2={y(tick)}
            stroke="#dfd8c9" strokeWidth="1" />
          <text x={left - 12} y={y(tick) + 4} textAnchor="end"
            fill="#6c655a" fontSize="12">{tick}</text>
        </g>
      ))}
      <line x1={split} x2={split} y1={top} y2={bottom}
        stroke="#b29138" strokeDasharray="5 5" />
      <text x={x(8) + 4} y={top + 15} fontSize="12" fill="#816316">ESTIMATES</text>
      <polyline points={actual} fill="none" stroke="#242424"
        strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={future} fill="none" stroke="#e3a100"
        strokeWidth="3.5" strokeDasharray="9 6" strokeLinejoin="round" />
      {history.map((r, i) => <circle key={r.week_start} cx={x(i)}
        cy={y(r.requests)} r="4" fill="#242424" />)}
      {predictions.map((r, i) => <circle key={r.week_start}
        cx={x(history.length + i)} cy={y(r.predicted_requests)}
        r="4.5" fill="#ffba23" stroke="#242424" strokeWidth="1.4" />)}
      {rows.map((r, i) => (i % 2 === 0 || i === rows.length - 1) ? (
        <text key={r.week_start} x={x(i)} y={bottom + 21} textAnchor="middle"
          fontSize="11" fill="#645d51">{r.week_start.slice(5)}</text>
      ) : null)}
      <text x={left} y={H - 6} fontSize="11" fill="#817768">
        2026 · Week starting (MM-DD)
      </text>
    </svg>
  </div>
);
export default ForecastChart;
