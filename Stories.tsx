import React, { useState } from "react";
import { Card } from "./components/ui";
import { smallBtn } from "./components/uiConfig";

// Qualitative side of the dashboard: short, ANONYMOUS student stories.
// Privacy rule baked into the form: no names or student IDs, only a first name placeholder like "A student".
interface Story { id: number; date: string; text: string; }

const Stories: React.FC = () => {
  const [stories, setStories] = useState<Story[]>([
    { id: 1, date: "2026-10-15", text: "A student said the Save a Swipe program let them keep studying on campus during a rough month." },
  ]);
  const [draft, setDraft] = useState("");

  const addStory = () => {
    if (!draft.trim()) return;
    setStories([{ id: Date.now(), date: new Date().toISOString().slice(0, 10), text: draft.trim() }, ...stories]);
    setDraft("");
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 className="page-title">Student Stories</h1>
      <p className="demo-banner">Demo stories only. They are held in browser memory and lost on refresh. Never enter personal identifiers or sensitive information.</p>
      <Card title="Add a story">
        <p style={{ fontSize: 13, margin: "6px 0" }}>Do not include names, emails, or student IDs.</p>
        <textarea aria-label="Anonymous story" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} style={{ width: "100%", boxSizing: "border-box" }} />
        <button onClick={addStory} style={{ ...smallBtn, marginTop: 8 }}>Save story</button>
      </Card>
      {stories.map((s) => (
        <Card key={s.id} title={s.date} style={{ marginTop: 14 }}>
          <p style={{ marginBottom: 0 }}>{s.text}</p>
        </Card>
      ))}
    </div>
  );
};

export default Stories;
