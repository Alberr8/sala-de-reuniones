import type { Lang } from "./types";

/** "mañana, 12:00" / "jue 18 dic, 12:00" — for calendar slots shown in the app. */
export function slotLabel(iso: string, lang: Lang, now = new Date()): string {
  const d = new Date(iso);
  const locale = lang === "en" ? "en-GB" : "es-ES";
  const time = d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86_400_000);
  const word = diff === 0 ? (lang === "en" ? "today" : "hoy") : diff === 1 ? (lang === "en" ? "tomorrow" : "mañana") : null;
  return `${word ?? d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}

/** Value for <input type="datetime-local"> in local time. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Next working day at 09:30, the default slot for a new invitation. */
export function nextWorkingSlot(now = new Date()): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 30);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
}
