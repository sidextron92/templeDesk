export const recurrenceFrequencies = [
  "daily",
  "weekdays",
  "weekly",
  "monthly",
  "custom",
] as const;

export type RecurrenceFrequency = (typeof recurrenceFrequencies)[number];

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseCalendarDate(value: string) {
  const match = datePattern.exec(value);
  if (!match) throw new Error("Expected a YYYY-MM-DD calendar date.");
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
}

function formatCalendarDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function addDays(value: string, days: number) {
  const date = parseCalendarDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return formatCalendarDate(date);
}

function addMonths(value: string, months: number, preferredDay?: number) {
  const date = parseCalendarDate(value);
  const day = preferredDay ?? date.getUTCDate();
  const target = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1),
  );
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return formatCalendarDate(target);
}

export function getNextOccurrenceDate(
  currentDate: string,
  frequency: RecurrenceFrequency,
  interval = 1,
  anchorDate = currentDate,
) {
  const safeInterval = Math.max(1, Math.trunc(interval));

  if (frequency === "monthly") {
    return addMonths(
      currentDate,
      safeInterval,
      parseCalendarDate(anchorDate).getUTCDate(),
    );
  }
  if (frequency === "weekly") return addDays(currentDate, safeInterval * 7);
  if (frequency === "daily" || frequency === "custom") {
    return addDays(currentDate, safeInterval);
  }

  let nextDate = addDays(currentDate, 1);
  while ([0, 6].includes(parseCalendarDate(nextDate).getUTCDay())) {
    nextDate = addDays(nextDate, 1);
  }
  return nextDate;
}

export function toIndiaCalendarDate(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export function fromIndiaCalendarDate(value: string) {
  return new Date(`${value}T00:00:00+05:30`);
}
