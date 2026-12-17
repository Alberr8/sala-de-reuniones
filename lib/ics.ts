/*
 * Calendar files (.ics, RFC 5545) so the room travels with an Outlook meeting:
 * - buildIcs: a meeting with the room link, to open in Outlook and send on.
 * - parseIcs: an Outlook meeting saved as .ics, to prefill a new room.
 * Client-safe: no server imports.
 */

export interface IcsMeeting {
  title: string;
  description: string;
  start: Date | null;
  end: Date | null;
  organizer: string;
  attendees: { name: string; email: string }[];
}

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 octets are folded with CRLF + space. */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 74) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
}

export function buildIcs(opts: { uid: string; title: string; description: string; url: string; start: Date; minutes: number; lang: "es" | "en" }): string {
  const en = opts.lang === "en";
  const end = new Date(opts.start.getTime() + opts.minutes * 60_000);
  const intro = en
    ? `Meeting with Claude. Enter the room: ${opts.url}\nBefore the meeting, each person briefs their own Claude in the room.`
    : `Reunión con Claude. Entrar en la sala: ${opts.url}\nAntes de la reunión, cada persona prepara el contexto de su Claude en la sala.`;
  const desc = opts.description ? `${intro}\n\n${opts.description}` : intro;
  const html = `<p><b>🤖 ${en ? "Meeting with Claude" : "Reunión con Claude"}</b><br>${en ? "Enter the room" : "Entrar en la sala"}: <a href="${opts.url}">${opts.url}</a></p>`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sala de reuniones//ES",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${opts.uid}@sala-de-reuniones`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(opts.start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(opts.title)}`,
    `LOCATION:${escapeText(opts.url)}`,
    `URL:${opts.url}`,
    `DESCRIPTION:${escapeText(desc)}`,
    `X-ALT-DESC;FMTTYPE=text/html:${escapeText(html)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

function unescapeText(s: string): string {
  return s.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
}

/** DTSTART;TZID=...:20261218T120000, DTSTART:20261218T110000Z or a date-only value. */
function parseDate(value: string): Date | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", s = "00", z] = m;
  // A TZID time is taken as local time: right for meetings in the viewer's own time zone.
  return z ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)) : new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

/** CN as Outlook writes it in companies: "Riesgo\, Alberto" → "Alberto Riesgo". */
function displayName(cn: string): string {
  const name = unescapeText(cn.replace(/^"|"$/g, "")).trim();
  const m = name.match(/^([^,]+),\s*(.+)$/);
  return m ? `${m[2]} ${m[1]}` : name;
}

export function parseIcs(text: string): IcsMeeting | null {
  const unfolded = text.replace(/\r?\n[ \t]/g, "");
  const ev = unfolded.match(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/);
  if (!ev) return null;
  const out: IcsMeeting = { title: "", description: "", start: null, end: null, organizer: "", attendees: [] };
  for (const raw of ev[1].split(/\r?\n/)) {
    const i = raw.indexOf(":");
    if (i < 0) continue;
    const head = raw.slice(0, i);
    const value = raw.slice(i + 1);
    const [name, ...params] = head.split(";");
    const cn = displayName(params.find((p) => p.toUpperCase().startsWith("CN="))?.slice(3) ?? "");
    switch (name.toUpperCase()) {
      case "SUMMARY": out.title = unescapeText(value).trim(); break;
      case "DESCRIPTION": out.description = unescapeText(value).trim(); break;
      case "DTSTART": out.start = parseDate(value.trim()); break;
      case "DTEND": out.end = parseDate(value.trim()); break;
      case "ORGANIZER": out.organizer = cn || value.replace(/^mailto:/i, ""); break;
      case "ATTENDEE": {
        const email = value.replace(/^mailto:/i, "").trim();
        out.attendees.push({ name: cn || nameFromEmail(email), email });
        break;
      }
    }
  }
  return out;
}

/** "javier.ruiz@x.com" → "Javier Ruiz": a readable name when the invitation only has the address. */
export function nameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Names of the people in a meeting, organizer first, without repeats. */
export function meetingPeople(m: Pick<IcsMeeting, "organizer" | "attendees">, max = 6): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of [m.organizer, ...m.attendees.map((a) => a.name || nameFromEmail(a.email))]) {
    // The add-in sends Outlook's display names as they are ("Riesgo, Alberto (dentsu)").
    const name = displayName(raw.replace(/\s*\(.*?\)\s*/g, " ").replace(/@.*/, "").trim());
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    names.push(name);
    if (names.length === max) break;
  }
  return names;
}

/** Agenda points written in the invitation as a list ("- …", "1. …", "• …"). */
export function agendaFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*(?:[-•*·]|\d+[.)])\s+(.{3,})$/)?.[1]?.trim())
    .filter((x): x is string => !!x && !/^https?:\/\//i.test(x))
    .slice(0, 10);
}
