/** Business-day deadlines in calendar dates. Timestamps stay in UTC elsewhere. */

export function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function parseIsoDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function isWeekend(value: Date): boolean {
  const day = value.getUTCDay();
  return day === 0 || day === 6;
}

export function addBusinessDays(startIso: string, days: number, holidays: Set<string>): string {
  const cursor = parseIsoDate(startIso);
  let added = 0;
  while (added < days) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const iso = isoDate(cursor);
    if (!isWeekend(cursor) && !holidays.has(iso)) added += 1;
  }
  return isoDate(cursor);
}

/** Initial beneficial ownership is due 10 business days after incorporation. */
export function initialBoDue(incorporatedOn: string, holidays: Set<string>): string {
  return addBusinessDays(incorporatedOn, 10, holidays);
}

/**
 * Annual return anniversary is one year after registration.
 * 29 February uses 28 February in a non-leap year.
 * The filing deadline is 30 business days after that anniversary.
 */
export function annualReturnWindow(incorporatedOn: string, holidays: Set<string>): {
  anniversary: string;
  deadline: string;
  leapDayReview: boolean;
} {
  const [year, month, day] = incorporatedOn.split("-").map(Number);
  const nextYear = year + 1;
  const leapDayReview = month === 2 && day === 29;
  const anniversaryDay = leapDayReview && !isLeapYear(nextYear) ? 28 : day;
  const anniversary = `${nextYear}-${String(month).padStart(2, "0")}-${String(anniversaryDay).padStart(2, "0")}`;
  return {
    anniversary,
    deadline: addBusinessDays(anniversary, 30, holidays),
    leapDayReview,
  };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function birthDateFromSaId(idNumber: string, today = new Date()): string | null {
  if (!/^\d{13}$/.test(idNumber)) return null;
  const yy = Number(idNumber.slice(0, 2));
  const month = idNumber.slice(2, 4);
  const day = idNumber.slice(4, 6);
  const currentYy = today.getUTCFullYear() % 100;
  const century = yy > currentYy ? 1900 : 2000;
  return `${century + yy}-${month}-${day}`;
}
