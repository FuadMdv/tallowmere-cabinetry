import { z } from "zod";
import { addDays, isWeekday } from "./clock";

/** One measurer, three visits a day. */
export const VISIT_TIMES = ["09:00", "11:30", "14:00"] as const;
export type VisitTime = (typeof VISIT_TIMES)[number];
export type Slot = { date: string; time: VisitTime };
/** `heldUntil` is a moment in milliseconds while the customer is paying, and null once the visit is booked. */
export type Visit = Slot & { heldUntil: number | null };

export const slotSchema = z.object({ date: z.iso.date(), time: z.enum(VISIT_TIMES) });

const FIRST_DAY = 2;
const LAST_DAY = 23;
/** A little longer than a Stripe page stays open (31 minutes), so nobody pays for a slot that has just been let go. */
export const HOLD_MS = 35 * 60_000;

export const sameSlot = (a: Slot, b: Slot) => a.date === b.date && a.time === b.time;
export const blocks = (visit: Visit, now: number) => visit.heldUntil === null || visit.heldUntil > now;

export function bookableDays(today: string): string[] {
  return Array.from({ length: LAST_DAY - FIRST_DAY + 1 }, (_, i) => addDays(today, FIRST_DAY + i)).filter(isWeekday);
}

export function isBookable(slot: Slot, today: string): boolean {
  return bookableDays(today).includes(slot.date);
}

export type OpenDay = { date: string; times: VisitTime[] };

export function openDays(today: string, taken: Slot[]): OpenDay[] {
  return bookableDays(today)
    .map((date) => ({ date, times: VISIT_TIMES.filter((time) => !taken.some((slot) => sameSlot(slot, { date, time }))) }))
    .filter((day) => day.times.length > 0);
}
