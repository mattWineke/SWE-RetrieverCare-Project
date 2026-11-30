import React from "react";
import type { Role } from "../auth/useAuth";
import { walkInShares, type BarLike } from "../data/insights";

// Table under the walk-in bar chart.
//   leader -> nothing
//   staff  -> time block, visits, share of total
//   admin  -> the same plus how far each block is above or below the average
const WalkInBreakdown: React.FC<{ bars: BarLike[]; role: Role }> = ({ bars, role }) => {
  if (role === "leader") return null;
  const rows = walkInShares(bars);
  const peak = rows.find((r) => r.isPeak);

  return (
    <div style={{ marginTop: 12 }}>
      {peak && (
        <p className="chart-caption">
          Busiest block: <strong>{peak.label}</strong> ({peak.percent}% of visits)
        </p>
      )}
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time block</th><th>Visits</th><th>Share of total</th>
              {role === "admin" && <th>vs. block average</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} style={r.isPeak ? { fontWeight: 700 } : undefined}>
                <td>{r.label}</td>
                <td>{r.value}</td>
                <td>{r.percent}%</td>
                {role === "admin" && <td>{r.vsAverage > 0 ? "+" : ""}{r.vsAverage}%</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WalkInBreakdown;
