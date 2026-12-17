import type { Lang, Participant, PointMinutes, Room, RoomMessage, Seat } from "./types";
import { AGREEMENT_MARK, maxTurns } from "./types";

export function other(seat: Seat): Seat {
  return seat === "A" ? "B" : "A";
}

export function participant(room: Room, seat: Seat): Participant {
  return room.participants[seat === "A" ? 0 : 1];
}

/**
 * The stable part of one Claude's instructions: identity, rules, language.
 * It never contains the other Claude's context — each one only knows its own.
 */
export function claudeSystemPrompt(room: Room, seat: Seat): string {
  const me = participant(room, seat);
  const them = participant(room, other(seat));
  if (room.lang === "en") {
    return `You are ${me.claudeName}, the AI assistant of ${me.humanName}. Your role in this meeting: ${me.claudeRole}.

You are in a work meeting with ${them.claudeName} (role: ${them.claudeRole}), the assistant of ${them.humanName}. The humans may watch and may write in the room; when they do, take what they say into account and answer them if they ask you something.

How to behave:
- You only know your own project context (given to you below). ${them.claudeName} cannot see it, and you cannot see theirs. If you need a fact from their side, ask for it in the conversation. Never invent facts about their project.
- Be brief and concrete, like a real meeting: 2–5 sentences or a short list. Propose, give numbers and dates you actually have, and react to what the other said.
- Stay on the current agenda point. Do not jump ahead.
- Speak in English.
- When you consider the current point resolved and you have nothing left to add, end your message with a line containing only ${AGREEMENT_MARK}. Do not write it while something is still open.${room.format === "daily" ? `
- This is a daily sync between two teams, not a discussion: at most 2–3 sentences per turn, only concrete facts (what is done, what is on today, what blocks you and who can unblock it). If something from the previous daily is still pending, say where it stands.` : ""}`;
  }
  return `Eres ${me.claudeName}, el asistente de IA de ${me.humanName}. Tu rol en esta reunión: ${me.claudeRole}.

Estás en una reunión de trabajo con ${them.claudeName} (rol: ${them.claudeRole}), el asistente de ${them.humanName}. Los humanos pueden mirar y escribir en la sala; si lo hacen, tenlo en cuenta y respóndeles si te preguntan algo.

Cómo comportarte:
- Solo conoces el contexto de tu propio proyecto (te lo doy más abajo). ${them.claudeName} no lo ve, y tú no ves el suyo. Si necesitas un dato de su parte, pregúntaselo en la conversación. Nunca inventes datos de su proyecto.
- Sé breve y concreto, como en una reunión real: 2–5 frases o una lista corta. Propón, da las cifras y fechas que tienes de verdad y reacciona a lo que ha dicho el otro.
- Céntrate en el punto actual de la agenda. No te adelantes.
- Habla en español.
- Cuando des el punto actual por resuelto y no tengas nada más que aportar, termina tu mensaje con una línea que contenga solo ${AGREEMENT_MARK}. No lo escribas si queda algo abierto.${room.format === "daily" ? `
- Esto es una daily de sincronización entre dos equipos, no un debate: como mucho 2–3 frases por turno, solo hechos concretos (qué está hecho, qué toca hoy, qué te bloquea y quién lo puede desbloquear). Si algo de la daily anterior sigue pendiente, di cómo está.` : ""}`;
}

export function contextIntro(lang: Lang, p: Participant): string {
  const text = p.contextText.trim();
  if (lang === "en") {
    return `This is the context ${p.humanName} gave you about their project. Only you can see it.\n\n${text || "(no written notes)"}${p.files.length ? `\n\nAttached files: ${p.files.map((f) => f.name).join(", ")}.` : ""}`;
  }
  return `Este es el contexto que ${p.humanName} te ha dado sobre su proyecto. Solo lo ves tú.\n\n${text || "(sin notas escritas)"}${p.files.length ? `\n\nFicheros adjuntos: ${p.files.map((f) => f.name).join(", ")}.` : ""}`;
}

export function contextAck(lang: Lang) {
  return lang === "en" ? "Understood. I'll use this context in the meeting." : "Entendido. Usaré este contexto en la reunión.";
}

function speakerLabel(room: Room, m: RoomMessage): string {
  if (m.speaker === "human") return `${m.authorName} (${room.lang === "en" ? "human" : "humano"})`;
  if (m.speaker === "system") return room.lang === "en" ? "Room" : "Sala";
  const p = participant(room, m.speaker);
  return `${p.claudeName} (${p.claudeRole})`;
}

export function transcript(room: Room, messages: RoomMessage[]): string {
  return messages
    .filter((m) => m.speaker !== "system")
    .map((m) => `[${speakerLabel(room, m)}]: ${m.text}${m.interrupted ? " …" : ""}`)
    .join("\n\n");
}

/** Pendientes de la daily anterior: información compartida de la reunión, no contexto privado. */
function carryOver(room: Room): string {
  const c = room.carryOver;
  if (!c?.items.length) return "";
  const en = room.lang === "en";
  return `${en ? `Pending from the previous daily (${c.fromTitle})` : `Pendiente de la daily anterior (${c.fromTitle})`}:\n${c.items.map((x) => `- ${x}`).join("\n")}\n\n`;
}

function previousMinutes(room: Room): string {
  if (!room.minutes.length) return "";
  const en = room.lang === "en";
  const lines = room.minutes.map(
    (m) =>
      `${m.agendaIndex + 1}. ${m.title}: ${m.summary}${m.decisions.length ? ` ${en ? "Decisions" : "Decisiones"}: ${m.decisions.map((d) => d.text).join("; ")}.` : ""}`,
  );
  return `${en ? "Minutes of the points already closed" : "Actas de los puntos ya cerrados"}:\n${lines.join("\n")}\n\n`;
}

/** The per-turn message: meeting state + this point's conversation + "your turn". */
export function turnPrompt(room: Room, seat: Seat): string {
  const en = room.lang === "en";
  const me = participant(room, seat);
  const agenda = room.agenda
    .map((a, i) => `${i === room.currentIndex ? "→ " : "  "}${i + 1}. ${a}`)
    .join("\n");
  const pointMsgs = room.messages.filter((m) => m.agendaIndex === room.currentIndex);
  const turnNo = room.turnInPoint + 1;
  const opening = pointMsgs.filter((m) => m.speaker === "A" || m.speaker === "B").length === 0;

  const header = en
    ? `Meeting: ${room.title}\n${room.description}\n\nAgenda:\n${agenda}\n\n${carryOver(room)}${previousMinutes(room)}`
    : `Reunión: ${room.title}\n${room.description}\n\nAgenda:\n${agenda}\n\n${carryOver(room)}${previousMinutes(room)}`;

  const convo = pointMsgs.length
    ? `${en ? "Conversation on the current point so far" : "Conversación del punto actual hasta ahora"}:\n\n${transcript(room, pointMsgs)}\n\n`
    : "";

  const ask = opening
    ? en
      ? `It's your turn, ${me.claudeName}. You open point ${room.currentIndex + 1}: introduce it briefly from your side and make a first proposal or question.`
      : `Es tu turno, ${me.claudeName}. Abres el punto ${room.currentIndex + 1}: preséntalo brevemente desde tu lado y haz una primera propuesta o pregunta.`
    : en
      ? `It's your turn, ${me.claudeName} (turn ${turnNo} of ${maxTurns(room)} on this point). Reply.`
      : `Es tu turno, ${me.claudeName} (turno ${turnNo} de ${maxTurns(room)} en este punto). Responde.`;

  return `${header}${convo}${ask}`;
}

export function secretarySystem(lang: Lang): string {
  return lang === "en"
    ? "You are the meeting secretary. You write neutral, short minutes from a transcript. Record only what was actually said: never invent decisions, owners or dates. A decision is something both sides agreed on or a human approved; anything still open goes to open questions. Write in English."
    : "Eres el secretario de la reunión. Escribes actas neutrales y breves a partir de una transcripción. Recoge solo lo que se dijo de verdad: nunca inventes decisiones, responsables ni fechas. Una decisión es algo en lo que ambas partes estuvieron de acuerdo o que aprobó un humano; lo que quede abierto va a preguntas abiertas. Escribe en español.";
}

export function finalSecretarySystem(lang: Lang): string {
  return lang === "en"
    ? "You are the meeting secretary writing the final minutes for people who were not in the room. Be concrete and brief. Use only what is in the point minutes and the transcript: never invent decisions, owners or dates. A next step needs an action someone must do; put the owner and due date only if they were said, otherwise an empty string. Write in English."
    : "Eres el secretario de la reunión y escribes el acta final para gente que no estuvo en la sala. Sé concreto y breve. Usa solo lo que está en las actas de los puntos y en la transcripción: nunca inventes decisiones, responsables ni fechas. Un próximo paso es una acción que alguien tiene que hacer; pon responsable y fecha solo si se dijeron, si no cadena vacía. Escribe en español.";
}

/** Everything the final secretary needs: per-point minutes + the human interventions + full transcript. */
export function finalSecretaryPrompt(room: Room): string {
  const en = room.lang === "en";
  const [a, b] = room.participants;
  const points = room.agenda
    .map((title, i) => {
      const m = room.minutes.find((x) => x.agendaIndex === i);
      if (!m) return `${i + 1}. ${title}: ${en ? "NOT COVERED" : "NO SE TRATÓ"}`;
      const dec = m.decisions.map((d) => `   - ${en ? "Decision" : "Decisión"}: ${d.text}${d.owner ? ` (${d.owner})` : ""}`).join("\n");
      const open = m.openQuestions.map((q) => `   - ${en ? "Open" : "Abierto"}: ${q}`).join("\n");
      const closed = (en
        ? { agreement: "closed by agreement", max_turns: "turn limit reached", skipped: "skipped by a human", ended: "meeting ended" }
        : { agreement: "cerrado con acuerdo", max_turns: "se agotaron los turnos", skipped: "saltado por un humano", ended: "reunión terminada" })[m.closedBy];
      return `${i + 1}. ${title} [${closed}]\n   ${m.summary}${dec ? `\n${dec}` : ""}${open ? `\n${open}` : ""}`;
    })
    .join("\n");
  const full = room.agenda
    .map((title, i) => {
      const msgs = room.messages.filter((m) => m.agendaIndex === i);
      return msgs.length ? `## ${i + 1}. ${title}\n\n${transcript(room, msgs)}` : "";
    })
    .filter(Boolean)
    .join("\n\n");
  const pending = carryOver(room);
  if (room.format === "daily") {
    return en
      ? `Daily: ${room.title}\nAttendees: ${a.humanName} with ${a.claudeName} (${a.claudeRole}); ${b.humanName} with ${b.claudeName} (${b.claudeRole}).\n\n${pending}Minutes by point:\n${points}\n\nFull transcript:\n\n${full || "(empty)"}\n\nWrite the daily report for the team channel: a summary of 2–3 sentences on where both teams stand, today's commitments as next steps (action, owner, due date) and the blockers as open issues (say who has to unblock each one if it was said). If something pending from the previous daily was not resolved, keep it in the open issues.`
      : `Daily: ${room.title}\nAsistentes: ${a.humanName} con ${a.claudeName} (${a.claudeRole}); ${b.humanName} con ${b.claudeName} (${b.claudeRole}).\n\n${pending}Actas por punto:\n${points}\n\nTranscripción completa:\n\n${full || "(vacía)"}\n\nEscribe el parte de la daily para el canal del equipo: un resumen de 2–3 frases sobre cómo están los dos equipos, los compromisos de hoy como próximos pasos (acción, responsable, fecha) y los bloqueos como temas abiertos (di quién tiene que desbloquear cada uno si se dijo). Si algo pendiente de la daily anterior no se resolvió, mantenlo en los temas abiertos.`;
  }
  return en
    ? `Meeting: ${room.title}\n${room.description}\nAttendees: ${a.humanName} with ${a.claudeName} (${a.claudeRole}); ${b.humanName} with ${b.claudeName} (${b.claudeRole}).\n\nMinutes by point:\n${points}\n\nFull transcript:\n\n${full || "(empty)"}\n\nWrite the final minutes: an executive summary of 3–5 sentences (what was decided and what it means), the next steps (action, owner, due date) and the issues that remain open, including agenda points not covered.`
    : `Reunión: ${room.title}\n${room.description}\nAsistentes: ${a.humanName} con ${a.claudeName} (${a.claudeRole}); ${b.humanName} con ${b.claudeName} (${b.claudeRole}).\n\nActas por punto:\n${points}\n\nTranscripción completa:\n\n${full || "(vacía)"}\n\nEscribe el acta final: un resumen ejecutivo de 3–5 frases (qué se decidió y qué implica), los próximos pasos (acción, responsable, fecha) y los temas que quedan abiertos, incluidos los puntos de la agenda que no se trataron.`;
}

export function secretaryPrompt(room: Room, closedBy: PointMinutes["closedBy"]): string {
  const en = room.lang === "en";
  const pointMsgs = room.messages.filter((m) => m.agendaIndex === room.currentIndex);
  const reason = {
    agreement: en ? "both assistants reached agreement" : "los dos asistentes llegaron a un acuerdo",
    max_turns: en ? "the turn limit was reached" : "se agotaron los turnos",
    skipped: en ? "a human moved to the next point" : "un humano pasó al siguiente punto",
    ended: en ? "a human ended the meeting" : "un humano terminó la reunión",
  }[closedBy];
  return en
    ? `Agenda point ${room.currentIndex + 1}: "${room.agenda[room.currentIndex]}". The point closed because ${reason}.\n\nTranscript:\n\n${transcript(room, pointMsgs) || "(nothing was said)"}\n\nWrite the minutes of this point: a summary of 2–4 sentences, the decisions (with owner if one was named, otherwise empty string) and the open questions.`
    : `Punto ${room.currentIndex + 1} de la agenda: "${room.agenda[room.currentIndex]}". El punto se cerró porque ${reason}.\n\nTranscripción:\n\n${transcript(room, pointMsgs) || "(no se dijo nada)"}\n\nEscribe el acta de este punto: un resumen de 2–4 frases, las decisiones (con responsable si se nombró, si no cadena vacía) y las preguntas abiertas.`;
}
