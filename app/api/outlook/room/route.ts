import { denied } from "@/lib/auth";
import { createRoom, newId } from "@/lib/store";
import { DAILY_AGENDA } from "@/lib/daily";
import { agendaFromText, meetingPeople } from "@/lib/ics";
import { publicOrigin } from "@/lib/origin";
import { validDate, validMinutes } from "@/lib/validate";
import type { Lang, Participant, Room } from "@/lib/types";
import { MAX_PARTICIPANTS, SEATS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Body {
  title?: string;
  body?: string;
  start?: string;
  minutes?: number;
  organizer?: string;
  attendees?: { name?: string; email?: string }[];
  format?: "daily" | "meeting";
  lang?: Lang;
}

/**
 * Llamada desde el complemento de Outlook («Reunión con Claude»): crea una sala
 * con el asunto, la hora y las personas de la convocatoria, y devuelve el enlace
 * que el complemento añade al cuerpo de la reunión. Cada persona completa luego
 * el contexto de su Claude en la sala.
 */
export async function POST(req: Request) {
  const no = await denied();
  if (no) return no;
  const b = (await req.json().catch(() => ({}))) as Body;
  const lang: Lang = b.lang === "en" ? "en" : "es";
  const en = lang === "en";
  const format = b.format === "meeting" ? "meeting" : "daily";
  const title = (b.title ?? "").trim().slice(0, 140) || (en ? "Meeting with Claude" : "Reunión con Claude");
  const text = (b.body ?? "").slice(0, 20_000);

  const people = meetingPeople({
    organizer: (b.organizer ?? "").slice(0, 120),
    attendees: (b.attendees ?? []).slice(0, 50).map((a) => ({ name: String(a.name ?? "").slice(0, 120), email: String(a.email ?? "").slice(0, 200) })),
  }, MAX_PARTICIPANTS);
  while (people.length < 2) people.push(en ? `Guest ${people.length}` : `Invitado ${people.length}`);

  const fromInvite = agendaFromText(text);
  const agenda = format === "daily" ? [...DAILY_AGENDA[lang]] : fromInvite.length ? fromInvite : [title];
  const description = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/https?:\/\//i.test(l) && !/^(?:[-•*·]|\d+[.)])\s/.test(l))
    .slice(0, 3)
    .join(" ")
    .slice(0, 400);

  const participants: Participant[] = people.map((name, i) => ({
    seat: SEATS[i],
    humanName: name,
    humanPresent: false,
    claudeName: en ? `${name.split(" ")[0]}'s Claude` : `Claude de ${name.split(" ")[0]}`,
    claudeRole: en ? "To be filled in" : "Por completar",
    contextText: "",
    files: [],
  }));

  const now = new Date().toISOString();
  const room: Room = {
    id: newId(),
    title,
    description,
    format,
    scheduledAt: validDate(b.start),
    durationMin: validMinutes(b.minutes),
    agenda,
    participants,
    status: "not_started",
    lang,
    currentIndex: 0,
    turnInPoint: 0,
    messages: [],
    minutes: [],
    activity: { kind: "idle" },
    pendingAction: null,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
  createRoom(room);
  return Response.json({ id: room.id, url: `${publicOrigin(req)}/rooms/${room.id}`, participants: people });
}
