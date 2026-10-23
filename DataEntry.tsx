import React, { useState } from "react";
import { Card } from "./components/ui";
import { smallBtn } from "./components/uiConfig";

type Entry = { week_start: string; total_requests: number; unique_students: number; food_pounds: number };
const DataEntry: React.FC = () => {
  const [week, setWeek] = useState("");
  const [requests, setRequests] = useState("");
  const [students, setStudents] = useState("");
  const [pounds, setPounds] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const addEntry = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const req = Number(requests), stu = Number(students), lbs = Number(pounds);
    if (!week || !requests.trim() || !students.trim() || !pounds.trim() ||
        !Number.isInteger(req) || req < 0 || !Number.isInteger(stu) || stu < 0 ||
        !Number.isFinite(lbs) || lbs < 0) {
      setError("Enter a week and valid nonnegative values."); return;
    }
    if (stu > req) { setError("Unique students cannot exceed requests."); return; }
    if (entries.some((entry) => entry.week_start === week)) {
      setError("That week is already in this browser session."); return;
    }
    setEntries((before) => [{ week_start: week, total_requests: req, unique_students: stu, food_pounds: lbs }, ...before]
      .sort((a, b) => b.week_start.localeCompare(a.week_start)));
    setWeek(""); setRequests(""); setStudents(""); setPounds(""); setError("");
  };
  return <div>
    <h1 className="page-title">Weekly Data Entry</h1>
    <p className="demo-banner">Preview only: entries stay in browser memory and are NOT saved to MySQL.
      Use the Python importer for actual database updates.</p>
    <Card title="Add aggregate weekly metrics">
      <form onSubmit={addEntry} className="entry-form">
        <label>Week start<input type="date" value={week} onChange={(e) => setWeek(e.target.value)} required /></label>
        <label>Total requests<input type="number" min="0" step="1" value={requests} onChange={(e) => setRequests(e.target.value)} required /></label>
        <label>Unique students<input type="number" min="0" step="1" value={students} onChange={(e) => setStudents(e.target.value)} required /></label>
        <label>Food distributed (lb)<input type="number" min="0" step="0.01" value={pounds} onChange={(e) => setPounds(e.target.value)} required /></label>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button type="submit" style={smallBtn}>Add to preview</button>
      </form>
    </Card>
    <Card title="Session entries">
      {entries.length === 0 ? <p>No entries yet.</p> :
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Week</th><th>Requests</th><th>Students</th><th>Food (lb)</th></tr></thead>
          <tbody>{entries.map((entry) => <tr key={entry.week_start}>
            <td>{entry.week_start}</td><td>{entry.total_requests}</td><td>{entry.unique_students}</td>
            <td>{entry.food_pounds.toFixed(2)}</td>
          </tr>)}</tbody>
        </table></div>}
    </Card>
  </div>;
};
export default DataEntry;
