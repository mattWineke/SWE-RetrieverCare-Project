import React, { useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { buildWeeklyRows, type ApiEntry } from "../data/insights";
import { Card } from "./ui";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// Weekly service detail from the backend (/api/data-entries).
//   leader -> not shown
//   staff  -> latest 8 weeks: requests, students, food, requests per student
//   admin  -> every week, plus change vs prior week, upload date, a data check, and a totals row
const ServiceDetailTable: React.FC = () => {
  const { user } = useAuth();
  const role = user?.role;
  const [entries, setEntries] = useState<ApiEntry[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!role || role === "leader") return; // leaders never load this
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/data-entries`);
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (!cancelled) { setEntries(data.entries ?? []); setStatus("ready"); }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [role]);

  if (!role || role === "leader") return null;

  const all = buildWeeklyRows(entries);
  const rows = role === "admin" ? all : all.slice(0, 8);
  const flagged = all.filter((r) => r.check !== "OK").length;
  const sum = (pick: (r: (typeof all)[number]) => number) => all.reduce((t, r) => t + pick(r), 0);

  return (
    <Card title="Weekly Service Detail" style={{ marginTop: 20 }}>
      <p className="section-intro">
        {role === "admin"
          ? "All uploaded weeks, with change from the prior week and data checks."
          : "The latest 8 uploaded weeks."}
      </p>

      {status === "loading" && <p>Loading weekly records…</p>}
      {status === "error" && <p role="alert">Could not load records. Check that the backend is running.</p>}
      {status === "ready" && all.length === 0 && <p>No weekly records yet. Upload a CSV on the Data Entry page.</p>}

      {status === "ready" && all.length > 0 && (
        <>
          {role === "admin" && (
            <p className="chart-caption">{all.length} weeks on file · {flagged} flagged for review</p>
          )}
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Week</th><th>Requests</th><th>Unique students</th><th>Food (lb)</th><th>Requests / student</th>
                  {role === "admin" && <><th>vs. prior week</th><th>Uploaded</th><th>Data check</th></>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.week}>
                    <td>{r.week}</td><td>{r.requests}</td><td>{r.students}</td>
                    <td>{r.foodLb.toFixed(2)}</td><td>{r.perStudent}</td>
                    {role === "admin" && (
                      <>
                        <td>{r.change}</td><td>{r.uploaded}</td>
                        <td style={r.check === "OK" ? undefined : { color: "#b00020", fontWeight: 700 }}>{r.check}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
              {role === "admin" && (
                <tfoot>
                  <tr style={{ fontWeight: 700 }}>
                    <td>Sum</td><td>{sum((r) => r.requests)}</td><td>{sum((r) => r.students)}</td>
                    <td>{sum((r) => r.foodLb).toFixed(2)}</td><td colSpan={4}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          {role === "admin" && (
            <p className="chart-caption">Unique students are counted per week, so the Sum column can count the same student more than once.</p>
          )}
        </>
      )}
    </Card>
  );
};

export default ServiceDetailTable;
