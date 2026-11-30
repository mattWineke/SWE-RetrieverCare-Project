import { fieldsFor, type Field } from "./access";
import type { Role } from "../auth/useAuth";

// SAMPLE records for the demo. The backend does not store student-level data yet
// (it only has weekly totals), so these are placeholders. Later, replace RECORDS
// with a fetch() to a new endpoint.
// IMPORTANT: in the real system the SERVER must remove fields before sending them.
// Hiding columns here only changes what is drawn; the data would still be in the browser.
export interface StudentRecord {
  caseId: string;
  category: "Food" | "Housing" | "Emergency Funds" | "Health";
  status: "Open" | "Resolved";
  dateOpened: string;
  studentName: string;
  studentId: string;
  email: string;
  notes: string;
}

const RECORDS: StudentRecord[] = [
  { caseId: "C-1001", category: "Food", status: "Resolved", dateOpened: "2026-10-01", studentName: "Student A", studentId: "AA11111", email: "a@umbc.edu", notes: "Enrolled in Save a Swipe." },
  { caseId: "C-1002", category: "Food", status: "Open", dateOpened: "2026-10-03", studentName: "Student B", studentId: "BB22222", email: "b@umbc.edu", notes: "Needs weekly pantry pickup." },
  { caseId: "C-1003", category: "Food", status: "Resolved", dateOpened: "2026-10-05", studentName: "Student C", studentId: "CC33333", email: "c@umbc.edu", notes: "Referred to SNAP screening." },
  { caseId: "C-1004", category: "Food", status: "Resolved", dateOpened: "2026-10-06", studentName: "Student D", studentId: "DD44444", email: "d@umbc.edu", notes: "Follow-up completed." },
  { caseId: "C-1005", category: "Food", status: "Open", dateOpened: "2026-10-09", studentName: "Student E", studentId: "EE55555", email: "e@umbc.edu", notes: "Waiting on documents." },
  { caseId: "C-1006", category: "Food", status: "Resolved", dateOpened: "2026-10-12", studentName: "Student F", studentId: "FF66666", email: "f@umbc.edu", notes: "Meal plan adjusted." },
  { caseId: "C-1007", category: "Housing", status: "Open", dateOpened: "2026-10-04", studentName: "Student G", studentId: "GG77777", email: "g@umbc.edu", notes: "Temporary housing request." },
  { caseId: "C-1008", category: "Housing", status: "Resolved", dateOpened: "2026-10-07", studentName: "Student H", studentId: "HH88888", email: "h@umbc.edu", notes: "Placed in short-term housing." },
  { caseId: "C-1009", category: "Emergency Funds", status: "Resolved", dateOpened: "2026-10-08", studentName: "Student I", studentId: "II99999", email: "i@umbc.edu", notes: "Grant approved." },
  { caseId: "C-1010", category: "Emergency Funds", status: "Open", dateOpened: "2026-10-10", studentName: "Student J", studentId: "JJ10101", email: "j@umbc.edu", notes: "Application under review." },
  { caseId: "C-1011", category: "Emergency Funds", status: "Resolved", dateOpened: "2026-10-11", studentName: "Student K", studentId: "KK12121", email: "k@umbc.edu", notes: "Funds sent." },
  { caseId: "C-1012", category: "Health", status: "Open", dateOpened: "2026-10-13", studentName: "Student L", studentId: "LL13131", email: "l@umbc.edu", notes: "Referred to Health Services." },
];

// A record with only the allowed fields filled in.
export type VisibleRecord = Partial<Record<Field, string>>;

// Each record trimmed down to what this role may see.
// Example: getVisibleRecords("staff")[0]
//   -> { caseId:"C-1001", category:"Food", status:"Resolved", dateOpened:"2026-10-01" }
// Example: getVisibleRecords("leader") -> []   (leaders get no individual records)
export function getVisibleRecords(role: Role): VisibleRecord[] {
  const allowed = fieldsFor(role);
  if (allowed.length === 0) return [];
  return RECORDS.map((rec) => {
    const out: VisibleRecord = {};
    for (const f of allowed) out[f] = rec[f];
    return out;
  });
}

// Totals per category (this is what leaders see).
// Example output: [{ category:"Food", count:6 }, { category:"Housing", count:2 }, ...]
export function categoryTotals(): { category: string; count: number }[] {
  const totals: Record<string, number> = {};
  for (const rec of RECORDS) totals[rec.category] = (totals[rec.category] ?? 0) + 1;
  return Object.entries(totals).map(([category, count]) => ({ category, count }));
}
