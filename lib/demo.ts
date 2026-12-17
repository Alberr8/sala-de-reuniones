import type { PointMinutes, Room, RoomMessage, Seat } from "./types";
import { AGREEMENT_MARK, isClaude } from "./types";
import { joinNames, participant } from "./prompts";
import type { FinalMinutesResult, MinutesResult, TurnResult } from "./claude";

/*
 * Demo mode: simulated Claudes so the room can be tried without an API key
 * and without spending anything. Each fake Claude only quotes facts from its
 * OWN context (the same rule as the real ones) and follows a fixed arc:
 * open → answer → propose → agree.
 */

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(abortError());
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(abortError());
    }, { once: true });
  });

function abortError() {
  const e = new Error("aborted");
  e.name = "AbortError";
  return e;
}

function facts(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim().replace(/[.;:]+$/, ""))
    .filter((l) => l.length > 12 && !/^proyecto:|^project:/i.test(l));
}

function words(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length > 3);
}

/** Facts ranked by overlap with the agenda point, then in order. */
function relevantFacts(all: string[], point: string): string[] {
  const keys = new Set(words(point));
  return all
    .map((f, i) => ({ f, i, score: words(f).filter((w) => keys.has(w)).length }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.f);
}


export function buildTurn(room: Room, seat: Seat): string {
  const en = room.lang === "en";
  const me = participant(room, seat);
  // The Claude this one addresses: the next at the table.
  const seats = room.participants;
  const them = seats[(seats.findIndex((p) => p.seat === seat) + 1) % seats.length];
  const n = seats.length;
  const point = room.agenda[room.currentIndex];
  const pointMsgs = room.messages.filter((m) => m.agendaIndex === room.currentIndex);
  const claudeTurns = pointMsgs.filter((m) => isClaude(m.speaker)).length;
  const mine = relevantFacts(facts(me.contextText), point);
  const pick = (n: number) => mine[(n + room.currentIndex * 2) % Math.max(mine.length, 1)] ?? (en ? "I have no data on this in my notes" : "no tengo datos sobre esto en mis notas");

  // Did a human write since this Claude last spoke?
  let lastMine = -1;
  pointMsgs.forEach((m, i) => { if (m.speaker === seat) lastMine = i; });
  const human = pointMsgs.slice(lastMine + 1).filter((m) => m.speaker === "human").at(-1);
  const humanLine = human
    ? en
      ? `${human.authorName}, noted: "${human.text.slice(0, 90)}${human.text.length > 90 ? "…" : ""}". I'll take it into account. `
      : `${human.authorName}, tomo nota: «${human.text.slice(0, 90)}${human.text.length > 90 ? "…" : ""}». Lo tengo en cuenta. `
    : "";
  const fileLine = me.files.length && claudeTurns < 2
    ? en ? ` I've also checked ${me.files[0].name}.` : ` También he revisado ${me.files[0].name}.`
    : "";

  if (room.format === "daily") {
    // Short arc that fits the two rounds of a daily: open, everyone answers, propose, all agree.
    const pending = room.carryOver?.items ?? [];
    const carry = room.currentIndex === 0 && claudeTurns === 0 && pending.length
      ? en ? ` From the previous daily, still pending: ${pending[0]}.` : ` De la daily anterior seguía pendiente: ${pending[0]}.`
      : "";
    const step = claudeTurns === 0 ? 0 : claudeTurns < n ? 1 : claudeTurns === n ? 2 : 3;
    switch (step) {
      case 0:
        return en
          ? `${humanLine}Point ${room.currentIndex + 1}, "${point}".${carry} From ${me.claudeRole}: ${pick(0)}.${fileLine} ${them.claudeName}, how is your side?`
          : `${humanLine}Punto ${room.currentIndex + 1}, «${point}».${carry} Por ${me.claudeRole}: ${pick(0)}.${fileLine} ${them.claudeName}, ¿cómo vais vosotros?`;
      case 1:
        return en
          ? `${humanLine}From ${me.claudeRole}: ${pick(0)}.${fileLine} To line it up I need ${them.humanName} to confirm their part today.`
          : `${humanLine}Por ${me.claudeRole}: ${pick(0)}.${fileLine} Para cuadrarlo necesito que ${them.humanName} me confirme su parte hoy.`;
      case 2: {
        const proposal = [
          en ? `${them.humanName} confirms today where yesterday's pending items stand` : `${them.humanName} confirma hoy cómo va lo pendiente de ayer`,
          en ? `${them.humanName} gives a heads-up as soon as today's part is ready and ${me.humanName} fits it into the plan` : `${them.humanName} avisa en cuanto tenga lo de hoy y ${me.humanName} lo encaja en su plan`,
          en ? `${me.humanName} escalates the blocker today and ${them.humanName} confirms when it is solved` : `${me.humanName} escala hoy el bloqueo y ${them.humanName} confirma cuando esté resuelto`,
        ][room.currentIndex % 3];
        return en
          ? `${humanLine}Done. Proposal: ${proposal}.\n${AGREEMENT_MARK}`
          : `${humanLine}Hecho. Propuesta: ${proposal}.\n${AGREEMENT_MARK}`;
      }
      default:
        return en ? `${humanLine}Agreed, noted.\n${AGREEMENT_MARK}` : `${humanLine}De acuerdo, apuntado.\n${AGREEMENT_MARK}`;
    }
  }

  const step = claudeTurns === 0 ? 0 : claudeTurns < n ? 1 : claudeTurns === n ? 2 : claudeTurns === n + 1 ? 3 : 4;
  switch (step) {
    case 0:
      return en
        ? `${humanLine}Opening point ${room.currentIndex + 1}, "${point}". From ${me.claudeRole}: ${pick(0)}.${fileLine} ${them.claudeName}, what do you have on your side that affects this?`
        : `${humanLine}Abro el punto ${room.currentIndex + 1}, «${point}». Desde ${me.claudeRole}: ${pick(0)}.${fileLine} ${them.claudeName}, ¿qué tienes tú de tu lado que afecte a esto?`;
    case 1:
      return en
        ? `${humanLine}Thanks. From ${me.claudeRole}, what matters here: ${pick(0)}.${fileLine} One question: could you confirm the figure you mentioned is up to date? I can't see your data.`
        : `${humanLine}Gracias. Desde ${me.claudeRole}, lo que importa aquí: ${pick(0)}.${fileLine} Una pregunta: ¿me confirmas que el dato que has dado está al día? Yo no veo tus datos.`;
    case 2:
      return en
        ? `${humanLine}Yes, it's current. Putting both sides together, Proposal: we plan "${point}" around this: ${pick(1)}. Does that work for you?`
        : `${humanLine}Sí, está al día. Juntando las dos partes, Propuesta: planificamos «${point}» teniendo en cuenta esto: ${pick(1)}. ¿Te encaja?`;
    case 3:
      return en
        ? `${humanLine}It works. I'd add, from my side: ${pick(1)}. Proposal: ${me.humanName} confirms this before the next point. I'm fine closing it.\n${AGREEMENT_MARK}`
        : `${humanLine}Me encaja. Añado, desde mi lado: ${pick(1)}. Propuesta: ${me.humanName} lo confirma antes del siguiente punto. Por mi parte se puede cerrar.\n${AGREEMENT_MARK}`;
    default:
      return en
        ? `${humanLine}Agreed, closed on my side.\n${AGREEMENT_MARK}`
        : `${humanLine}De acuerdo, cerrado por mi parte.\n${AGREEMENT_MARK}`;
  }
}

export async function demoTurn(
  room: Room,
  seat: Seat,
  onDelta: (t: string) => void,
  signal: AbortSignal,
): Promise<TurnResult> {
  const text = buildTurn(room, seat);
  await sleep(900, signal); // "thinking"
  let out = "";
  for (const piece of text.split(/(\s+)/)) {
    out += piece;
    onDelta(piece);
    if (piece.trim()) await sleep(28 + Math.random() * 40, signal);
  }
  return { text: out, refused: false };
}

function sentences(msgs: RoomMessage[]) {
  return msgs.flatMap((m) => m.text.split(/(?<=[.?!])\s+/)).map((s) => s.trim()).filter(Boolean);
}

export async function demoMinutes(room: Room, closedBy: PointMinutes["closedBy"]): Promise<MinutesResult> {
  await new Promise((r) => setTimeout(r, 1200));
  const en = room.lang === "en";
  const point = room.agenda[room.currentIndex];
  const msgs = room.messages.filter((m) => m.agendaIndex === room.currentIndex && m.speaker !== "system");
  if (!msgs.length) {
    return {
      summary: en ? `Point "${point}" was not discussed.` : `El punto «${point}» no se llegó a tratar.`,
      decisions: [],
      openQuestions: [en ? `Pending: ${point}` : `Pendiente: ${point}`],
    };
  }
  const all = sentences(msgs);
  const proposals = all.filter((s) => /^(Propuesta|Proposal):/i.test(s) || /(Propuesta|Proposal):/.test(s));
  const questions = all.filter((s) => s.endsWith("?"));
  const agreed = closedBy === "agreement";
  const names = joinNames(room.participants.map((p) => p.claudeName), room.lang);
  return {
    summary: en
      ? `${names} discussed "${point}" in ${msgs.length} messages, each bringing data from their own side. ${agreed ? "They reached agreement." : "The point closed without full agreement."} (Demo-mode minutes.)`
      : `${names} trataron «${point}» en ${msgs.length} mensajes, cada uno con datos de su lado. ${agreed ? "Llegaron a un acuerdo." : "El punto se cerró sin acuerdo completo."} (Acta de modo demo.)`,
    decisions: agreed
      ? proposals.map((p) => { const d = p.replace(/^.*?(Propuesta|Proposal):\s*/i, ""); return { text: d.charAt(0).toUpperCase() + d.slice(1), owner: "" }; })
      : [],
    openQuestions: agreed ? [] : questions.slice(-2),
  };
}

export async function demoFinalMinutes(room: Room): Promise<FinalMinutesResult> {
  await new Promise((r) => setTimeout(r, 1500));
  const en = room.lang === "en";
  const humans = room.participants.map((p) => p.humanName);
  const decisions = room.minutes.flatMap((m) => m.decisions);
  const agreed = room.minutes.filter((m) => m.closedBy === "agreement").length;
  const uncovered = room.agenda.filter((_, i) => !room.minutes.some((m) => m.agendaIndex === i));

  // A decision that starts with a human's name ("Lucía lo confirma…") has that human as owner.
  const seen = new Set<string>();
  const nextSteps = decisions
    .filter((d) => !seen.has(d.text) && !!seen.add(d.text))
    .map((d) => {
      const owner = d.owner || humans.find((h) => d.text.startsWith(h)) || "";
      return { action: d.text, owner, due: "" };
    });
  // In a daily, the blockers each Claude reported ("Bloqueo: …") are the open issues.
  const blockers = room.format === "daily"
    ? [...new Set(room.messages.filter((m) => isClaude(m.speaker))
        .flatMap((m) => sentences([m]))
        .map((x) => x.match(/(?:Bloqueo|Blocker)s?:\s*(.+)$/i)?.[1]?.trim())
        .filter((x): x is string => !!x && !/^(ninguno|none|no hay|nothing)\b/i.test(x))
        .map((x) => x.charAt(0).toUpperCase() + x.slice(1)))]
    : [];
  const openIssues = [
    ...blockers,
    ...room.minutes.flatMap((m) => m.openQuestions),
    ...uncovered.map((p) => (en ? `Agenda point not covered: ${p}` : `Punto de la agenda sin tratar: ${p}`)),
  ];
  const first = decisions.slice(0, 2).map((d) => d.text.replace(/[.]+$/, ""));

  const summary = en
    ? `"${room.title}" covered ${room.minutes.length} of ${room.agenda.length} agenda points, ${agreed} of them with agreement. ${first.length ? `Main decisions: ${first.join("; ")}.` : "No decisions were recorded."} ${openIssues.length ? `${openIssues.length} issue(s) remain open.` : "Nothing remains open."} (Demo-mode final minutes.)`
    : `«${room.title}» trató ${room.minutes.length} de ${room.agenda.length} puntos de la agenda, ${agreed} con acuerdo. ${first.length ? `Decisiones principales: ${first.join("; ")}.` : "No se registraron decisiones."} ${openIssues.length ? `Quedan ${openIssues.length} tema(s) abierto(s).` : "No queda nada abierto."} (Acta final de modo demo.)`;
  return { executiveSummary: summary, nextSteps, openIssues };
}
