/** Helpers for check-in/out time and monthly attendance aggregation. */

export function parseTimeToMinutes(value?: string | null): number | null {
  if (!value) return null;
  const m = String(value).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function calcDayHours(checkIn?: string | null, checkOut?: string | null, dailyHours = 9) {
  const inMin = parseTimeToMinutes(checkIn);
  const outMin = parseTimeToMinutes(checkOut);
  if (inMin === null || outMin === null) {
    return { workedHours: 0, regularHours: 0, overtimeHours: 0 };
  }
  let diff = outMin - inMin;
  if (diff < 0) diff += 24 * 60; // overnight shift
  const workedHours = Math.round((diff / 60) * 100) / 100;
  const regularHours = Math.min(workedHours, dailyHours);
  const overtimeHours = Math.max(0, Math.round((workedHours - dailyHours) * 100) / 100);
  return { workedHours, regularHours, overtimeHours };
}

export function monthPeriodFromDate(dateStr: string) {
  return String(dateStr || "").slice(0, 7);
}
