import { DateTime } from "luxon";
import { ZONE } from "../config.js";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Har response mein time ek hi format mein: IST, bina milliseconds
export const toIso = (dt: DateTime) =>
  dt.setZone(ZONE).toISO({ suppressMilliseconds: true, includeOffset: true })!;

// "2026-12-17" ya "17/12/2026", dono padh leta hai
export function parseLooseDate(raw: string): string | null {
  const s = raw.trim();
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  const dt = dmy
    ? DateTime.fromObject({ year: +dmy[3]!, month: +dmy[2]!, day: +dmy[1]! })
    : DateTime.fromISO(s);
  return dt.isValid ? dt.toISODate() : null;
}

// User input ke liye strict YYYY-MM-DD (2026-02-30 jaisi date reject)
export function parseIsoDate(raw: string): string | null {
  if (!DATE_ONLY.test(raw)) return null;
  const dt = DateTime.fromISO(raw);
  return dt.isValid ? dt.toISODate() : null;
}

// Reschedule ke naye time ke liye. Offset na ho toh IST maano.
export function parseDateTime(raw: string): DateTime | null {
  if (DATE_ONLY.test(raw.trim())) return null; // sirf date, time nahi
  const dt = DateTime.fromISO(raw.trim(), { zone: ZONE, setZone: true });
  return dt.isValid ? dt : null;
}