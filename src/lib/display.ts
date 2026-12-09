/** The one date format in the app: "YYYY-MM-DD" -> "DD-MM-YYYY". */
export const fmtDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("-") : iso);

export function toIsoTimestamp(value: string): string | null {
  const normalized = value.replace(/BRT$/, "GMT-0300").replace(/CET$/, "GMT+0100");
  const time = Date.parse(normalized);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export function formatTimestamp(value: string): string {
  const iso = toIsoTimestamp(value);
  if (!iso) return "Timestamp unavailable";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata",
  }) + " IST";
}

export function formatDay(value: string): string {
  const iso = toIsoTimestamp(value);
  return iso ? new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "Date unavailable";
}

export function formatClock(value: string): string {
  const iso = toIsoTimestamp(value);
  return iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "";
}
