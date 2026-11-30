import React, { useState, useEffect } from "react";

interface DataEntryRow {
  week_start: string;
  total_requests: number;
  unique_students: number;
  food_pounds: number;
  created_at?: string;
}

export const AdminManagement: React.FC = () => {
  // User Creation State
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("staff");
  const [userMsg, setUserMsg] = useState<{ text: string; error: boolean } | null>(null);

  // Data Entries List State
  const [entries, setEntries] = useState<DataEntryRow[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);

  // Fetch entries on load
  const fetchEntries = async () => {
    setLoadingEntries(true);
    try {
      const res = await fetch("http://" + "127.0.0.1:8000/api/data-entries");
      if (res.ok) {
        const data = await res.json();
        setEntries(data.entries || []);
      }
    } catch (err) {
      console.error("Failed to load data entries:", err);
    } finally {
      setLoadingEntries(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  // Handle Account Creation
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserMsg(null);

    try {
      const res = await fetch("http://" + "127.0.0.1:8000/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password, role }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to create account.");

      setUserMsg({ text: data.message, error: false });
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("staff");
    } catch (err: any) {
      setUserMsg({ text: err.message, error: true });
    }
  };

  // Handle Single Entry Deletion
  const handleDeleteEntry = async (weekStart: string) => {
    if (!window.confirm(`Are you sure you want to delete the record for week ${weekStart}?`)) return;

    try {
      const res = await fetch("http://" + `127.0.0.1:8000/api/data-entries/${weekStart}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEntries((prev) => prev.filter((item) => item.week_start !== weekStart));
      }
    } catch (err) {
      alert("Failed to delete entry.");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "900px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <h2 style={{ color: "#1e293b", marginBottom: "8px" }}>⚙️ Admin Portal & Quality Control</h2>
      <p style={{ color: "#64748b", marginBottom: "28px" }}>Manage team access rights and review/remove uploaded service records.</p>

      {/* SECTION 1: CREATE USER ACCOUNT */}
      <section style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.06)", marginBottom: "32px" }}>
        <h3 style={{ marginTop: 0, color: "#334155" }}>👤 Create New Team Account</h3>
        
        {userMsg && (
          <div style={{ padding: "10px 14px", borderRadius: "6px", marginBottom: "16px", backgroundColor: userMsg.error ? "#fef2f2" : "#f0fdf4", color: userMsg.error ? "#dc2626" : "#16a34a", border: `1px solid ${userMsg.error ? "#fecaca" : "#bbf7d0"}` }}>
            {userMsg.text}
          </div>
        )}

        <form onSubmit={handleCreateUser} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Jane Doe" required style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Email Address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@umbc.edu" required style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Initial Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Account Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1", backgroundColor: "#fff" }}>
              <option value="admin">Admin</option>
              <option value="leader">Campus Leader</option>
              <option value="staff">Staff</option>
            </select>
          </div>

          <div style={{ gridColumn: "span 2", marginTop: "8px" }}>
            <button type="submit" style={{ padding: "10px 20px", backgroundColor: "#FDB813", color: "#000", border: "none", borderRadius: "6px", fontWeight: 700, cursor: "pointer" }}>
              Create Account
            </button>
          </div>
        </form>
      </section>

      {/* SECTION 2: DATA QUALITY CONTROL / RECORD DELETION */}
      <section style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, color: "#334155" }}>📊 Data Entry Quality Check & Deletion</h3>
          <button onClick={fetchEntries} style={{ padding: "6px 12px", fontSize: "12px", borderRadius: "4px", border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", cursor: "pointer" }}>
            🔄 Refresh
          </button>
        </div>

        {loadingEntries ? (
          <p style={{ color: "#64748b" }}>Loading records...</p>
        ) : entries.length === 0 ? (
          <p style={{ color: "#64748b" }}>No uploaded data records found in database.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f1f5f9", textAlign: "left" }}>
                <th style={{ padding: "10px", borderBottom: "2px solid #cbd5e1" }}>Week Starting</th>
                <th style={{ padding: "10px", borderBottom: "2px solid #cbd5e1" }}>Total Requests</th>
                <th style={{ padding: "10px", borderBottom: "2px solid #cbd5e1" }}>Unique Students</th>
                <th style={{ padding: "10px", borderBottom: "2px solid #cbd5e1" }}>Food (lbs)</th>
                <th style={{ padding: "10px", borderBottom: "2px solid #cbd5e1", textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr key={row.week_start} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "10px", fontWeight: 600 }}>{row.week_start}</td>
                  <td style={{ padding: "10px" }}>{row.total_requests}</td>
                  <td style={{ padding: "10px" }}>{row.unique_students}</td>
                  <td style={{ padding: "10px" }}>{row.food_pounds}</td>
                  <td style={{ padding: "10px", textAlign: "center" }}>
                    <button onClick={() => handleDeleteEntry(row.week_start)} style={{ backgroundColor: "#ef4444", color: "#fff", border: "none", padding: "6px 12px", borderRadius: "4px", fontSize: "12px", fontWeight: 600, cursor: "pointer" }}>
                      🗑️ Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};

export default AdminManagement;
