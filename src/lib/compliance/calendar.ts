import { addBusinessDays, initialBoDue, isoDate } from "@/lib/deadlines";

export type DerivedDeadline = {
  kind: string;
  title: string;
  dueOn: string;
};

function anniversaryInYear(incorporatedOn: string, year: number): string {
  const [, month, day] = incorporatedOn.split("-").map(Number);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const safeDay = month === 2 && day === 29 && !leap ? 28 : day;
  return `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
}

function nextOnOrAfter(incorporatedOn: string, todayIso: string): string {
  const year = Number(todayIso.slice(0, 4));
  const thisYear = anniversaryInYear(incorporatedOn, year);
  return thisYear >= todayIso ? thisYear : anniversaryInYear(incorporatedOn, year + 1);
}

/** Deadlines derived from the incorporation date. These are reminders, not filings. */
export function deriveDeadlines(incorporatedOn: string, holidays: Set<string>, today = new Date()): DerivedDeadline[] {
  const todayIso = isoDate(today);
  const anniversary = nextOnOrAfter(incorporatedOn, todayIso);
  const initialBo = initialBoDue(incorporatedOn, holidays);
  const taxYear = Number(todayIso.slice(0, 4));
  const taxDue = `${taxYear}-12-31` >= todayIso ? `${taxYear}-12-31` : `${taxYear + 1}-12-31`;
  const items: DerivedDeadline[] = [
    { kind: "annual_return", title: "CIPC annual return", dueOn: addBusinessDays(anniversary, 30, holidays) },
    { kind: "bo_update", title: "Beneficial ownership update", dueOn: anniversary },
    { kind: "bbbee_affidavit", title: "B-BBEE affidavit renewal", dueOn: anniversary },
    { kind: "tax_reminder", title: "Company income tax reminder", dueOn: taxDue },
  ];
  if (initialBo >= todayIso) {
    items.unshift({ kind: "initial_bo", title: "Initial beneficial ownership filing", dueOn: initialBo });
  }
  return items;
}

export function reminderOffsets(): number[] {
  return [30, 14, 7, 1];
}

export function daysUntil(dueOn: string, today = new Date()): number {
  const due = Date.parse(`${dueOn}T00:00:00.000Z`);
  const start = Date.parse(`${isoDate(today)}T00:00:00.000Z`);
  return Math.round((due - start) / 86_400_000);
}
