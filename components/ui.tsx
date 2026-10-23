import React, { useEffect } from "react";
export const COLORS = { dark: "#14243b", gold: "#f2bb36" };
export const smallBtn: React.CSSProperties = {
  background: COLORS.dark, color: "white", border: 0, borderRadius: 10,
  padding: "10px 16px", fontWeight: 600, cursor: "pointer"
};
export const Card: React.FC<React.PropsWithChildren<{
  title: string; onMore?: () => void; style?: React.CSSProperties
}>> = ({ title, onMore, style, children }) =>
  <section className="metric-card" style={style}>
    <header className="card-header"><h2>{title}</h2>
      {onMore && <button type="button" className="more-button" onClick={onMore}
        aria-label={"More information about " + title}>More info</button>}
    </header>{children}
  </section>;
export type Bar = { label: string; value: number };
export const BarChart: React.FC<{ bars: Bar[] }> = ({ bars }) => {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return <div className="bar-chart" role="img"
    aria-label={bars.map((b) => b.label + ": " + b.value).join(", ")}>
    {bars.map((b) => <div className="bar-column" key={b.label}>
      <strong>{b.value}</strong><div className="bar-track">
        <div className="bar-fill" style={{ height: String(b.value / max * 100) + "%" }} />
      </div>
    </div>)}
  </div>;
};
export const BarLabels: React.FC<{ bars: Bar[] }> = ({ bars }) =>
  <div className="bar-labels" aria-hidden="true">{bars.map((b) => <span key={b.label}>{b.label}</span>)}</div>;
export const PieChart: React.FC<{ percent: number }> = ({ percent }) => {
  const p = Math.min(100, Math.max(0, percent));
  return <div className="donut-chart" role="img" aria-label={p + " percent"}
    style={{ background: "conic-gradient(#e3ac24 0 " + p + "%, #e8edf3 " + p + "% 100%)" }}>
    <span>{p}%</span>
  </div>;
};
export const StatBox: React.FC<{ label: string; value: string | number }> = ({ label, value }) =>
  <div className="stat-box"><small>{label}</small><strong>{value}</strong></div>;
export const Modal: React.FC<React.PropsWithChildren<{ title: string; onClose: () => void }>> =
  ({ title, onClose, children }) => {
    useEffect(() => {
      const handle = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
      window.addEventListener("keydown", handle);
      return () => window.removeEventListener("keydown", handle);
    }, [onClose]);
    return <div className="modal-backdrop" onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}>
      <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2><p>{children}</p>
        <button type="button" onClick={onClose} style={smallBtn} autoFocus>Close</button>
      </section>
    </div>;
  };
