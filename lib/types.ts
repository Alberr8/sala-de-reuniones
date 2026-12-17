export type Lang = "es" | "en";
export type MeetingStatus = "not_started" | "running" | "paused" | "ended";
export type Seat = "A" | "B" | "C" | "D" | "E" | "F";
/** Asientos en orden de mesa. Una sala tiene entre MIN_PARTICIPANTS y MAX_PARTICIPANTS. */
export const SEATS: Seat[] = ["A", "B", "C", "D", "E", "F"];
export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 6;

export function isSeat(x: unknown): x is Seat {
  return typeof x === "string" && (SEATS as string[]).includes(x);
}

export function isClaude(speaker: RoomMessage["speaker"]): speaker is Seat {
  return isSeat(speaker);
}

export interface ContextFile {
  id: string;
  name: string;
  kind: "text" | "pdf";
  size: number;
  /** Stored on disk under data/uploads/<roomId>/<id>; never sent to the browser. */
  storedAs: string;
}

export interface Participant {
  seat: Seat;
  humanName: string;
  humanPresent: boolean;
  claudeName: string;
  claudeRole: string;
  /** Free text the human pasted about their project. */
  contextText: string;
  files: ContextFile[];
}

export interface RoomMessage {
  id: string;
  ts: string;
  agendaIndex: number;
  speaker: Seat | "human" | "system";
  /** For human messages: who wrote it. For Claudes: the Claude's name. */
  authorName: string;
  text: string;
  /** The Claude marked the point as agreed at the end of this turn. */
  agreed?: boolean;
  interrupted?: boolean;
}

export interface Decision {
  text: string;
  owner: string;
}

export interface PointMinutes {
  agendaIndex: number;
  title: string;
  summary: string;
  decisions: Decision[];
  openQuestions: string[];
  closedBy: "agreement" | "max_turns" | "skipped" | "ended";
}

export interface NextStep {
  action: string;
  /** Empty when nobody was named. Never invented. */
  owner: string;
  /** Empty when no date was said. Free text as said in the meeting ("12/12", "antes del lanzamiento"). */
  due: string;
}

/** Whole-meeting minutes, written once the meeting ends. */
export interface FinalMinutes {
  executiveSummary: string;
  nextSteps: NextStep[];
  openIssues: string[];
  /** How many agenda points had minutes when this was written. */
  pointsCovered: number;
  generatedAt: string;
}

export type Activity =
  | { kind: "idle" }
  | { kind: "thinking"; seat: Seat }
  | { kind: "speaking"; seat: Seat; messageId: string }
  | { kind: "secretary"; agendaIndex: number }
  | { kind: "closing" };

/** "daily": sincronización diaria corta entre dos equipos; "meeting": reunión con agenda libre. */
export type RoomFormat = "meeting" | "daily";

/** Lo que quedó pendiente en la daily anterior, compartido con los dos Claudes. */
export interface CarryOver {
  fromRoomId: string;
  fromTitle: string;
  items: string[];
}

export interface Room {
  id: string;
  title: string;
  description: string;
  /** Ausente en salas antiguas: cuentan como "meeting". */
  format?: RoomFormat;
  carryOver?: CarryOver | null;
  /** When the meeting is in the calendar (ISO), if it came from or went to Outlook. */
  scheduledAt?: string | null;
  /** Length in minutes of that calendar slot. */
  durationMin?: number | null;
  agenda: string[];
  /** Entre 2 y 6, en orden de asiento (A, B, C…). */
  participants: Participant[];
  status: MeetingStatus;
  lang: Lang;
  currentIndex: number;
  /** Claude turns already taken in the current point. */
  turnInPoint: number;
  messages: RoomMessage[];
  minutes: PointMinutes[];
  /** Written when the meeting ends; absent in rooms created before this existed. */
  finalMinutes?: FinalMinutes | null;
  activity: Activity;
  /** Asked from the UI; the runner applies it at the next safe moment. */
  pendingAction: "next" | "end" | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RoomEvent =
  | { type: "room"; room: Room }
  | { type: "delta"; messageId: string; seat: Seat; text: string };

/** Rondas por punto: en cada ronda habla cada Claude una vez. Con 2 personas salen 6 turnos (reunión) y 4 (daily). */
export const MAX_ROUNDS_PER_POINT = 3;
export const DAILY_MAX_ROUNDS_PER_POINT = 2;

export function maxTurns(room: Pick<Room, "format" | "participants">): number {
  return (room.format === "daily" ? DAILY_MAX_ROUNDS_PER_POINT : MAX_ROUNDS_PER_POINT) * room.participants.length;
}
export const AGREEMENT_MARK = "[ACUERDO]";
