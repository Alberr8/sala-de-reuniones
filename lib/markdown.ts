import type { Room } from "./types";
import { isDaily } from "./daily";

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

  const daily = isDaily(room);
  const L = daily
    ? { doc: en ? "Daily report" : "Parte de la daily", summary: en ? "Where we stand" : "Cómo estamos", steps: en ? "Today's commitments" : "Compromisos de hoy", open: en ? "Blockers and pending items" : "Bloqueos y pendientes" }
    : { doc: en ? "Minutes" : "Acta", summary: en ? "Executive summary" : "Resumen ejecutivo", steps: en ? "Next steps" : "Próximos pasos", open: en ? "Open issues" : "Temas abiertos" };
  const out: string[] = [];
  out.push(`# ${L.doc} — ${room.title}`, "");
  if (room.description) out.push(room.description, "");
  out.push(`- **${en ? "Date" : "Fecha"}:** ${date}`);
  out.push(`- **${en ? "Attendees" : "Asistentes"}:** ${a.humanName} ${en ? "with" : "con"} ${a.claudeName} (${a.claudeRole}); ${b.humanName} ${en ? "with" : "con"} ${b.claudeName} (${b.claudeRole})`);
  out.push(`- **${en ? "Points covered" : "Puntos tratados"}:** ${room.minutes.length}/${room.agenda.length}`, "");
  if (room.carryOver?.items.length) {
    out.push(`## ${en ? "Carried over from" : "Viene de"} ${room.carryOver.fromTitle}`, "");
    room.carryOver.items.forEach((x) => out.push(`- ${x}`));
    out.push("");
  }

  const f = room.finalMinutes;
  if (f) {
    out.push(`## ${L.summary}`, "", f.executiveSummary, "");
    out.push(`## ${L.steps}`, "");
    if (!f.nextSteps.length) out.push(en ? "_No next steps recorded._" : "_No hay próximos pasos registrados._");
    else {
      out.push(`| # | ${en ? "Action" : "Acción"} | ${en ? "Owner" : "Responsable"} | ${en ? "Due" : "Fecha"} |`, "|---|---|---|---|");
      f.nextSteps.forEach((s, i) => out.push(`| ${i + 1} | ${cell(s.action)} | ${cell(s.owner) || "—"} | ${cell(s.due) || "—"} |`));
    }
    out.push("");
    if (f.openIssues.length) {
      out.push(`## ${L.open}`, "");
      f.openIssues.forEach((q) => out.push(`- ${q}`));
      out.push("");
    }
  } else if (room.status === "ended") {
    out.push(en ? "_The final minutes have not been written._" : "_El acta final no se ha generado._", "");
  }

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
    decisions.forEach((d, i) => out.push(`| ${i + 1} | ${cell(d.text)} | ${cell(d.owner) || "—"} | ${d.agendaIndex + 1}. ${d.point} |`));
  }
  out.push("");
  return out.join("\n");
}

function cell(s: string) {
  return s.replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}
