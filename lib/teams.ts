import type { Room } from "./types";
import { isDaily } from "./daily";
import { joinNames } from "./prompts";

/**
 * Texto listo para pegar en un canal de Teams: título, asistentes, resumen,
 * compromisos o próximos pasos y bloqueos o temas abiertos. Sin tablas, que Teams no pinta.
 */
export function teamsText(room: Room): string {
  const en = room.lang === "en";
  const daily = isDaily(room);
  const f = room.finalMinutes;
  const out: string[] = [];
  out.push(`${daily ? "🗓️" : "📋"} ${room.title}`);
  out.push(`${en ? "With" : "Con"} ${joinNames(room.participants.map((p) => `${p.humanName} (${p.claudeRole})`), room.lang)}`, "");
  if (!f) {
    out.push(en ? "(The final minutes have not been written yet.)" : "(El acta final aún no se ha escrito.)");
    return out.join("\n");
  }
  out.push(daily ? (en ? "Where we stand" : "Cómo estamos") : en ? "Summary" : "Resumen");
  out.push(f.executiveSummary, "");
  out.push(daily ? (en ? "✅ Today's commitments" : "✅ Compromisos de hoy") : en ? "✅ Next steps" : "✅ Próximos pasos");
  if (!f.nextSteps.length) out.push(en ? "• None" : "• Ninguno");
  for (const n of f.nextSteps) {
    const who = [n.owner, n.due].filter(Boolean).join(", ");
    out.push(`• ${n.action}${who ? ` — ${who}` : ""}`);
  }
  if (f.openIssues.length) {
    out.push("", daily ? (en ? "⛔ Blockers and pending items" : "⛔ Bloqueos y pendientes") : en ? "⚠️ Open issues" : "⚠️ Temas abiertos");
    for (const q of f.openIssues) out.push(`• ${q}`);
  }
  return out.join("\n");
}
