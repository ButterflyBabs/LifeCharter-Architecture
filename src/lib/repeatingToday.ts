import { clockLabel, isDueOn, scheduleLabel, type RecurringRule } from "@/lib/recurring";

export interface RepeatingRow extends RecurringRule {
  id: string;
  title: string;
  priority: string | null;
  time_of_day: string | null;
}
export interface RepeatingItem {
  title: string;
  href: string | null;
  time: string | null;
  schedule: string;
}

const LINK = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"]+/i;

// The repeating tasks due on a calendar day (YYYY-MM-DD) and not checked off yet, timed ones first.
// A web address written in the title becomes the link and is left out of the words.
export function repeatingToday(rows: RepeatingRow[], doneIds: Set<string>, day: string): RepeatingItem[] {
  const [y, m, d] = day.split("-").map(Number);
  return rows
    .filter((r) => isDueOn(r, y, m, d) && !doneIds.has(r.id))
    .sort((a, b) => (a.time_of_day ?? "99").localeCompare(b.time_of_day ?? "99"))
    .map((r) => {
      const found = r.title.match(LINK)?.[0].replace(/[.,)]+$/, "") ?? null;
      const words = found ? r.title.replace(found, "").replace(/\s+/g, " ").replace(/[\s:,(-]+$/, "").trim() : r.title;
      return {
        title: words || r.title,
        href: found ? (/^https?:/i.test(found) ? found : `https://${found}`) : null,
        time: r.time_of_day ? clockLabel(r.time_of_day) : null,
        schedule: scheduleLabel(r),
      };
    });
}
