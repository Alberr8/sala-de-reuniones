import "server-only";
import crypto from "node:crypto";
import type { PointMinutes, Room, RoomMessage, Seat } from "./types";
import { maxTurns } from "./types";
import { emit, getRoom, saveRoom } from "./store";
import { splitAgreement, streamTurn, writeFinalMinutes, writeMinutes } from "./claude";
import { participant } from "./prompts";

/**
 * The meeting loop runs on the server, one per room, so every open browser
 * sees the same meeting. The UI only changes room.status / room.pendingAction;
 * the loop reads them before each step.
 */
interface RunnerState {
  active: Set<string>;
  aborters: Map<string, AbortController>;
}
const g = globalThis as unknown as { __salaRunner?: RunnerState };
const rs: RunnerState = g.__salaRunner ?? (g.__salaRunner = { active: new Set(), aborters: new Map() });

/** Interrupt the turn being written right now (used by Next point / End). */
export function interruptTurn(roomId: string) {
  rs.aborters.get(roomId)?.abort();
}

function isAbort(err: unknown) {
  return err instanceof Error && (err.name === "AbortError" || err.name === "APIUserAbortError" || /abort/i.test(err.message));
}

function pointMessages(room: Room) {
  return room.messages.filter((m) => m.agendaIndex === room.currentIndex);
}

/** Close when the last two Claude turns (one each) both marked agreement, or turns ran out. */
function closingReason(room: Room): PointMinutes["closedBy"] | null {
  // Agreement first: when both happen on the last allowed turn, the point closed by agreement.
  const claudeMsgs = pointMessages(room).filter((m) => m.speaker === "A" || m.speaker === "B");
  const [prev, last] = claudeMsgs.slice(-2);
  if (prev && last && prev.speaker !== last.speaker && prev.agreed && last.agreed) return "agreement";
  if (room.turnInPoint >= maxTurns(room)) return "max_turns";
  return null;
}

async function closePoint(room: Room, closedBy: PointMinutes["closedBy"]) {
  room.activity = { kind: "secretary", agendaIndex: room.currentIndex };
  saveRoom(room);
  try {
    const m = await writeMinutes(room, closedBy);
    room.minutes = room.minutes.filter((x) => x.agendaIndex !== room.currentIndex);
    room.minutes.push({
      agendaIndex: room.currentIndex,
      title: room.agenda[room.currentIndex],
      summary: m.summary,
      decisions: m.decisions,
      openQuestions: m.openQuestions,
      closedBy,
    });
    room.minutes.sort((a, b) => a.agendaIndex - b.agendaIndex);
  } catch (err) {
    room.lastError = errorText(room, err);
  }
  room.currentIndex += 1;
  room.turnInPoint = 0;
  room.activity = { kind: "idle" };
  if (room.currentIndex >= room.agenda.length) room.status = "ended";
  saveRoom(room);
}

/** Final secretary pass over the whole meeting. Runs once when the meeting ends. */
async function closeMeeting(room: Room) {
  room.activity = { kind: "closing" };
  saveRoom(room);
  try {
    const f = await writeFinalMinutes(room);
    room.finalMinutes = { ...f, pointsCovered: room.minutes.length, generatedAt: new Date().toISOString() };
    room.lastError = null;
  } catch (err) {
    room.lastError = errorText(room, err);
    console.error(err);
  }
  room.activity = { kind: "idle" };
  saveRoom(room);
}

function errorText(room: Room, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  return room.lang === "en" ? `Error talking to Claude: ${msg}` : `Error al hablar con Claude: ${msg}`;
}

async function takeTurn(room: Room, seat: Seat) {
  const me = participant(room, seat);
  const msg: RoomMessage = {
    id: crypto.randomUUID().slice(0, 8),
    ts: new Date().toISOString(),
    agendaIndex: room.currentIndex,
    speaker: seat,
    authorName: me.claudeName,
    text: "",
  };
  room.activity = { kind: "thinking", seat };
  saveRoom(room);

  const ac = new AbortController();
  rs.aborters.set(room.id, ac);
  let started = false;
  try {
    const res = await streamTurn(
      room,
      seat,
      (delta) => {
        if (!started) {
          started = true;
          room.activity = { kind: "speaking", seat, messageId: msg.id };
          saveRoom(room);
        }
        msg.text += delta;
        emit(room.id, { type: "delta", messageId: msg.id, seat, text: delta });
      },
      ac.signal,
    );
    const { text, agreed } = splitAgreement(res.text);
    msg.text = res.refused && !text
      ? room.lang === "en" ? "(I can't answer this turn.)" : "(No puedo responder en este turno.)"
      : text;
    msg.agreed = agreed;
    room.messages.push(msg);
    room.turnInPoint += 1;
    room.lastError = null;
  } catch (err) {
    if (isAbort(err)) {
      // Keep whatever was already said, marked as cut off.
      if (msg.text.trim()) {
        msg.text = splitAgreement(msg.text).text;
        msg.interrupted = true;
        room.messages.push(msg);
        room.turnInPoint += 1;
      }
    } else {
      room.lastError = errorText(room, err);
      room.status = "paused"; // stop the loop; a human can resume
      console.error(err);
    }
  } finally {
    rs.aborters.delete(room.id);
    room.activity = { kind: "idle" };
    saveRoom(room);
  }
}

/** Start the loop for a room if it isn't already running. Safe to call any time. */
export function kick(roomId: string) {
  if (rs.active.has(roomId)) return;
  rs.active.add(roomId);
  run(roomId)
    .catch((err) => console.error("runner", err))
    .finally(() => rs.active.delete(roomId));
}

async function run(roomId: string) {
  for (;;) {
    const room = getRoom(roomId);
    if (!room) return;

    if (room.pendingAction === "next") {
      room.pendingAction = null;
      if (room.currentIndex < room.agenda.length) await closePoint(room, "skipped");
      continue;
    }
    if (room.pendingAction === "end") {
      room.pendingAction = null;
      if (room.currentIndex < room.agenda.length && pointMessages(room).length) {
        await closePoint(room, "ended");
      }
      room.status = "ended";
      room.activity = { kind: "idle" };
      saveRoom(room);
      continue;
    }
    if (room.status === "ended") {
      // Single attempt: on failure lastError is shown and a human can regenerate.
      if (!room.finalMinutes) await closeMeeting(room);
      return;
    }
    if (room.status !== "running") return;
    if (room.currentIndex >= room.agenda.length) {
      room.status = "ended";
      saveRoom(room);
      continue;
    }

    const reason = closingReason(room);
    if (reason) {
      await closePoint(room, reason);
      continue;
    }
    // Claude A opens each point; then they alternate.
    const seat: Seat = room.turnInPoint % 2 === 0 ? "A" : "B";
    await takeTurn(room, seat);
  }
}
