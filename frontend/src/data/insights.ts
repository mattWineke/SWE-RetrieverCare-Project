// Helper math for the extra detail that staff and admin see.
// Keeping it here (not inside components) keeps the components short.

export type BarLike = { label: string; value: number };

export interface WalkInShare {
  label: string;
  value: number;
  percent: number;      // this block's share of all visits
  vsAverage: number;    // % above or below the average block
  isPeak: boolean;      // true for the busiest block
}

// Example: walkInShares([{label:"8am-10am",value:25},{label:"11am-2pm",value:8},
//                        {label:"3pm-5pm",value:12},{label:"6pm-8pm",value:18}])
//   first item -> { label:"8am-10am", value:25, percent:40, vsAverage:59, isPeak:true }
export function walkInShares(bars: BarLike[]): WalkInShare[] {
  const total = bars.reduce((sum, b) => sum + b.value, 0);
  const max = Math.max(0, ...bars.map((b) => b.value));
  const avg = bars.length ? total / bars.length : 0;
  return bars.map((b) => ({
    label: b.label,
    value: b.value,
    percent: total ? Math.round((b.value / total) * 100) : 0,
    vsAverage: avg ? Math.round((b.value / avg - 1) * 100) : 0,
    isPeak: total > 0 && b.value === max,
  }));
}

// "About N" counts: turns a percent into a count.
// Example: share(63, 75) -> 47
export function share(total: number, percent: number): number {
  return Math.round((total * percent) / 100);
}

// One row from the backend (/api/data-entries).
export interface ApiEntry {
  week_start: string;
  total_requests: number;
  unique_students: number;
  food_pounds: number;
  created_at?: string;
}

export interface WeeklyRow {
  week: string;
  requests: number;
  students: number;
  foodLb: number;
  perStudent: string;  // requests per unique student
  change: string;      // requests vs the week before, e.g. "+12%"
  uploaded: string;    // date the record was added
  check: string;       // "OK" or a short warning (shown to admin)
}

// Example: buildWeeklyRows([{week_start:"2026-10-05",total_requests:50,unique_students:40,food_pounds:120},
//                           {week_start:"2026-09-28",total_requests:40,unique_students:35,food_pounds:100}])
//   first row -> { week:"2026-10-05", perStudent:"1.25", change:"+25%", check:"OK", ... }
export function buildWeeklyRows(entries: ApiEntry[]): WeeklyRow[] {
  // Newest first, so the NEXT item in the list is the previous week.
  const sorted = [...entries].sort((a, b) => b.week_start.localeCompare(a.week_start));
  return sorted.map((e, i) => {
    const prev = sorted[i + 1];
    let change = "–";
    if (prev && prev.total_requests > 0) {
      const pct = Math.round(((e.total_requests - prev.total_requests) / prev.total_requests) * 100);
      change = (pct > 0 ? "+" : "") + pct + "%";
    }
    let check = "OK";
    if (e.unique_students > e.total_requests) check = "Students exceed requests";
    else if (e.food_pounds === 0) check = "No food recorded";
    return {
      week: e.week_start,
      requests: e.total_requests,
      students: e.unique_students,
      foodLb: e.food_pounds,
      perStudent: e.unique_students > 0 ? (e.total_requests / e.unique_students).toFixed(2) : "–",
      change,
      uploaded: e.created_at ? String(e.created_at).slice(0, 10) : "–",
      check,
    };
  });
}
