import { hasRealClock, wallTime } from "@/company/clock";

// The sample data lives on one fixed day, so dates on screen never drift. Dates are plain
// "2027-01-06" strings in the shop's own time zone.

export const TODAY = "2027-01-06";
/** What the clock on the wall shows on that day. */
const NOW_TIME = "10:40";

/** Chicago time. */
export const TIME_ZONE = "America/Chicago";
export const today = () => (hasRealClock() ? wallTime(TIME_ZONE).slice(0, 10) : TODAY);
export const nowTime = () => (hasRealClock() ? wallTime(TIME_ZONE).slice(11, 16) : NOW_TIME);

const DAY = 86_400_000;
const parse = (date: string) => new Date(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number) => new Date(parse(date).getTime() + days * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((parse(to).getTime() - parse(from).getTime()) / DAY);
export const isWeekday = (date: string) => ![0, 6].includes(parse(date).getUTCDay());
export const mondayOf = (date: string) => addDays(date, -((parse(date).getUTCDay() + 6) % 7));

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
  return (date: string) => formatter.format(parse(date));
};
/** "Tue, Jan 12" */
export const shortDate = format({ weekday: "short", month: "short", day: "numeric" });
/** "Tuesday, January 12" */
export const longDate = format({ weekday: "long", month: "long", day: "numeric" });
/** "Jan 12" */
export const dayMonth = format({ month: "short", day: "numeric" });
/** "Jan" */
export const monthName = format({ month: "short" });
/** "Jan 12, 2027" */

/** "14:00" becomes "2:00 PM" */
export function clockTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function minutesBetween(from: string, to: string): number {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  return minutes(to) - minutes(from);
}
