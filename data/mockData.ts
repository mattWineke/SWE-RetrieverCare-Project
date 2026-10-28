import type { Bar } from "../components/ui";
export type Range = "today" | "week" | "month" | "year";
export type DashboardData = {
  walkIns: Bar[];
  screenedPercent: number;
  casesResolvedPercent: number;
  casesStudents: number;
  saveASwipe: { utilization: number; enrollment: number; swipesLost: number };
};
export const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" }, { key: "week", label: "This Week" },
  { key: "month", label: "This Month" }, { key: "year", label: "This Year" }
];
// Fictional UI figures; not sourced from MySQL, FastAPI, or student records.
const sample: Record<Range, DashboardData> = {
  today: { walkIns: [{ label: "Morning", value: 9 }, { label: "Afternoon", value: 14 }, { label: "Evening", value: 4 }],
    screenedPercent: 68, casesResolvedPercent: 54, casesStudents: 13,
    saveASwipe: { utilization: 18, enrollment: 43, swipesLost: 2 } },
  week: { walkIns: [{ label: "Mon", value: 23 }, { label: "Tue", value: 31 }, { label: "Wed", value: 19 },
    { label: "Thu", value: 27 }, { label: "Fri", value: 16 }],
    screenedPercent: 74, casesResolvedPercent: 62, casesStudents: 57,
    saveASwipe: { utilization: 104, enrollment: 91, swipesLost: 8 } },
  month: { walkIns: [{ label: "Week 1", value: 91 }, { label: "Week 2", value: 110 },
    { label: "Week 3", value: 98 }, { label: "Week 4", value: 115 }],
    screenedPercent: 71, casesResolvedPercent: 67, casesStudents: 148,
    saveASwipe: { utilization: 412, enrollment: 203, swipesLost: 17 } },
  year: { walkIns: [{ label: "Winter", value: 402 }, { label: "Spring", value: 553 },
    { label: "Summer", value: 290 }, { label: "Fall", value: 475 }],
    screenedPercent: 76, casesResolvedPercent: 69, casesStudents: 529,
    saveASwipe: { utilization: 1362, enrollment: 588, swipesLost: 72 } }
};
export const getDashboardData = (range: Range): DashboardData => sample[range];
export const totalWalkIns = (data: DashboardData): number => data.walkIns.reduce((sum, b) => sum + b.value, 0);
const cell = (value: string | number) => '"' + String(value).replace(/"/g, '""') + '"';
export const toCsv = (range: Range, data: DashboardData): string => {
  const rows: (string | number)[][] = [
    ["DEMO VALUES ONLY - NOT FROM DATABASE", range], ["Metric", "Value"],
    ["Total walk-ins", totalWalkIns(data)], ["Screened percent", data.screenedPercent],
    ["Resolved percent", data.casesResolvedPercent], ["Cases students", data.casesStudents],
    ["Swipe utilization", data.saveASwipe.utilization], ["Swipe enrollment", data.saveASwipe.enrollment],
    ["Swipes lost", data.saveASwipe.swipesLost],
    ...data.walkIns.map((b) => ["Walk-ins " + b.label, b.value])
  ];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
};
