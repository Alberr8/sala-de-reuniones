import type { Lang, Room } from "./types";

/** Agenda fija de una daily de sincronización. */
export const DAILY_AGENDA: Record<Lang, string[]> = {
  es: ["Qué hemos hecho desde la última daily", "Qué toca hoy", "Bloqueos y dependencias entre equipos"],
  en: ["What we did since the last daily", "What's on today", "Blockers and cross-team dependencies"],
};

export function isDaily(room: Pick<Room, "format">): boolean {
  return room.format === "daily";
}

export function shortDate(d: Date, lang: Lang): string {
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "es-ES", { day: "numeric", month: "short" }).replace(/\.$/, "");
}

/** «Daily SFMC × Creatividad · 16 dic» → «Daily SFMC × Creatividad». Solo quita una fecha final. */
export function baseTitle(title: string): string {
  return title.replace(/\s+·\s+\d{1,2}\s+\p{L}+\.?$/u, "").trim();
}

export function dailyTitle(base: string, lang: Lang, d = new Date()): string {
  return `${baseTitle(base)} · ${shortDate(d, lang)}`;
}

/** Lo que pasa a la siguiente daily: bloqueos y compromisos del parte, o lo abierto de los puntos. */
export function carryOverItems(room: Room): string[] {
  const f = room.finalMinutes;
  const raw = f
    ? [
        ...f.openIssues,
        ...f.nextSteps.map((n) => `${n.action}${n.owner ? ` (${n.owner})` : ""}`),
      ]
    : room.minutes.flatMap((m) => m.openQuestions);
  const seen = new Set<string>();
  return raw
    .map((x) => x.trim())
    .filter((x) => x && !seen.has(x.toLowerCase()) && !!seen.add(x.toLowerCase()))
    .slice(0, 8);
}
