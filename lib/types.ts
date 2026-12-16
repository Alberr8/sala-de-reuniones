export type Lang = "es" | "en";
export type MeetingStatus = "not_started" | "running" | "paused" | "ended";
export type Seat = "A" | "B";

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

export type Activity =
  | { kind: "idle" }
  | { kind: "thinking"; seat: Seat }
  | { kind: "speaking"; seat: Seat; messageId: string }
  | { kind: "secretary"; agendaIndex: number };

export interface Room {
  id: string;
  title: string;
  description: string;
  agenda: string[];
  participants: [Participant, Participant];
  status: MeetingStatus;
  lang: Lang;
  currentIndex: number;
  /** Claude turns already taken in the current point. */
  turnInPoint: number;
  messages: RoomMessage[];
  minutes: PointMinutes[];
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

export const MAX_TURNS_PER_POINT = 6;
export const AGREEMENT_MARK = "[ACUERDO]";
