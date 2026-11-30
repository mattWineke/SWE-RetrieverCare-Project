import React from "react";
import { useAuth } from "../auth/useAuth";
import { FIELD_LABELS, displayCount, fieldsFor } from "../data/access";
import { categoryTotals, getVisibleRecords } from "../data/students";
import { Card } from "./ui";

// Shows student information at the level the logged-in person is cleared for:
//   leader -> category totals only (groups under 5 hidden as "<5")
//   staff  -> de-identified case table
//   admin  -> full table (names, IDs, emails, notes) with a warning banner
const StudentInfoPanel: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;
  const role = user.role;

  const columns = fieldsFor(role);           // columns this role may see
  const records = getVisibleRecords(role);   // rows, already trimmed to those columns

  return (
    <Card title="Student Information" style={{ marginTop: 20 }}>
      <p className="section-intro">Sample data. Student-level records are not in the backend yet.</p>

      {role === "admin" && (
        <p role="alert" style={{ color: "#b00020", fontWeight: 700, margin: "8px 0" }}>
          Contains identifiable student information. Do not share or screenshot.
        </p>
      )}
      {role === "staff" && (
        <p className="chart-caption">De-identified view: names, IDs, emails and notes are hidden.</p>
      )}
      {role === "leader" && (
        <p className="chart-caption">Summary view: totals only. Groups smaller than 5 are hidden.</p>
      )}

      {/* Leader: category totals */}
      {role === "leader" && (
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Category</th><th>Students with cases</th></tr></thead>
            <tbody>
              {categoryTotals().map((c) => (
                <tr key={c.category}><td>{c.category}</td><td>{displayCount(c.count, role)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Staff and admin: record table (only the columns they may see) */}
      {role !== "leader" && (
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr>{columns.map((f) => <th key={f}>{FIELD_LABELS[f]}</th>)}</tr></thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={i}>{columns.map((f) => <td key={f}>{r[f]}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default StudentInfoPanel;
