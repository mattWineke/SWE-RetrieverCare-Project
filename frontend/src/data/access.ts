// ONE place that decides who may see which student information.
// To change a rule later, edit this file only.
//
// Clearance, from LEAST to MOST:  leader  <  staff  <  admin
import type { Role } from "../auth/useAuth";

// Every piece of student info the dashboard might show.
export type Field =
  | "caseId"      // anonymous case number, e.g. "C-1001"
  | "category"    // Food, Housing, ...
  | "status"      // Open / Resolved
  | "dateOpened"
  | "studentName"
  | "studentId"   // UMBC ID
  | "email"
  | "notes";      // free-text case notes (most sensitive)

// Which roles may see each field.
//  leader: no individual records, only category totals
//  staff:  de-identified records (no name, ID, email or notes)
//  admin:  everything
export const FIELD_ACCESS: Record<Field, Role[]> = {
  caseId: ["staff", "admin"],
  category: ["staff", "admin"],
  status: ["staff", "admin"],
  dateOpened: ["staff", "admin"],
  studentName: ["admin"],
  studentId: ["admin"],
  email: ["admin"],
  notes: ["admin"],
};

export const FIELD_LABELS: Record<Field, string> = {
  caseId: "Case",
  category: "Category",
  status: "Status",
  dateOpened: "Opened",
  studentName: "Student",
  studentId: "UMBC ID",
  email: "Email",
  notes: "Case notes",
};

// One-line description of each tier (shown in the dashboard header tag).
export const TIER_NOTE: Record<Role, string> = {
  leader: "Summary view",
  staff: "De-identified detail",
  admin: "Full identifiable detail",
};

const ALL_FIELDS = Object.keys(FIELD_ACCESS) as Field[];

// Which columns this role may see.
// Example: fieldsFor("staff")  ->  ["caseId","category","status","dateOpened"]
// Example: fieldsFor("leader") ->  []
export function fieldsFor(role: Role): Field[] {
  return ALL_FIELDS.filter((f) => FIELD_ACCESS[f].includes(role));
}

// Leaders only see category totals. A total smaller than this is hidden as "<5",
// so nobody can work out WHICH student a tiny group is.
export const CATEGORY_MIN_COUNT = 5;

// Example: displayCount(3, "leader")  -> "<5"
//          displayCount(12, "leader") -> "12"
//          displayCount(3, "staff")   -> "3"   (staff and admin see exact numbers)
export function displayCount(count: number, role: Role): string {
  if (role === "leader" && count < CATEGORY_MIN_COUNT) return `<${CATEGORY_MIN_COUNT}`;
  return String(count);
}
