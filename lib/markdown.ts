import type { Room } from "./types";

export function allDecisions(room: Room) {
  return room.minutes.flatMap((m) => m.decisions.map((d) => ({ ...d, agendaIndex: m.agendaIndex, point: m.title })));
}

export function toMarkdown(room: Room): string {
  const en = room.lang === "en";
  const [a, b] = room.participants;
  const date = new Date(room.updatedAt).toLocaleDateString(en ? "en-GB" : "es-ES", { day: "numeric", month: "long", year: "numeric" });
  const closed: Record<string, string> = en
    ? { agreement: "agreement", max_turns: "turn limit", skipped: "skipped by a human", ended: "meeting ended" }
    : { agreement: "acuerdo", max_turns: "límite de turnos", skipped: "saltado por un humano", ended: "reunión terminada" };

  const out: string[] = [];
  out.push(`# ${en ? "Minutes" : "Acta"} — ${room.title}`, "");
  if (room.description) out.push(room.description, "");
  out.push(`- **${en ? "Date" : "Fecha"}:** ${date}`);
  out.push(`- **${en ? "Attendees" : "Asistentes"}:** ${a.humanName} ${en ? "with" : "con"} ${a.claudeName} (${a.claudeRole}); ${b.humanName} ${en ? "with" : "con"} ${b.claudeName} (${b.claudeRole})`);
  out.push(`- **${en ? "Points covered" : "Puntos tratados"}:** ${room.minutes.length}/${room.agenda.length}`, "");

  out.push(`## ${en ? "Agenda" : "Agenda"}`, "");
  room.agenda.forEach((p, i) => out.push(`${i + 1}. ${p}`));
  out.push("");

  out.push(`## ${en ? "Minutes by point" : "Acta por punto"}`, "");
  room.agenda.forEach((p, i) => {
    const m = room.minutes.find((x) => x.agendaIndex === i);
    out.push(`### ${i + 1}. ${p}`, "");
    if (!m) {
      out.push(en ? "_Not covered._" : "_No se trató._", "");
      return;
    }
    out.push(m.summary, "", `_${en ? "Closed by" : "Cerrado por"}: ${closed[m.closedBy]}_`, "");
    if (m.decisions.length) {
      out.push(`**${en ? "Decisions" : "Decisiones"}**`, "");
      m.decisions.forEach((d) => out.push(`- ${d.text}${d.owner ? ` — _${d.owner}_` : ""}`));
      out.push("");
    }
    if (m.openQuestions.length) {
      out.push(`**${en ? "Open questions" : "Preguntas abiertas"}**`, "");
      m.openQuestions.forEach((q) => out.push(`- ${q}`));
      out.push("");
    }
  });

  const decisions = allDecisions(room);
  out.push(`## ${en ? "All decisions" : "Todas las decisiones"}`, "");
  if (!decisions.length) out.push(en ? "_No decisions recorded._" : "_No hay decisiones registradas._");
  else {
    out.push(`| # | ${en ? "Decision" : "Decisión"} | ${en ? "Owner" : "Responsable"} | ${en ? "Point" : "Punto"} |`, "|---|---|---|---|");
    decisions.forEach((d, i) => out.push(`| ${i + 1} | ${d.text.replace(/\|/g, "\\|")} | ${d.owner || "—"} | ${d.agendaIndex + 1}. ${d.point} |`));
  }
  out.push("");
  return out.join("\n");
}
