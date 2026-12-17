import type { PointMinutes, Room, RoomMessage, Seat } from "./types";
import { isClaude, maxTurns } from "./types";

/* Turn-taking rules, kept free of server imports so they can be tested on their own. */

export function pointMessages(room: Room) {
  return room.messages.filter((m) => m.agendaIndex === room.currentIndex);
}

function claudeMessages(room: Room) {
  return pointMessages(room).filter((m) => isClaude(m.speaker));
}

/** Close when every Claude's latest turn on this point marked agreement, or turns ran out. */
export function closingReason(room: Room): PointMinutes["closedBy"] | null {
  // Agreement first: when both happen on the last allowed turn, the point closed by agreement.
  const msgs = claudeMessages(room);
  const lastBySeat = new Map<Seat, RoomMessage>();
  for (const m of msgs) lastBySeat.set(m.speaker as Seat, m);
  const all = room.participants.every((p) => lastBySeat.get(p.seat)?.agreed);
  if (all && msgs.at(-1)?.agreed) return "agreement";
  if (room.turnInPoint >= maxTurns(room)) return "max_turns";
  return null;
}

/**
 * Who speaks next. First round: everyone once, in seat order, starting with a
 * different Claude on each point. After that, a Claude named in the last turn
 * answers next (like a selector in a group chat); otherwise the round goes on.
 */
export function nextSeat(room: Room): Seat {
  const seats = room.participants.map((p) => p.seat);
  const n = seats.length;
  const msgs = claudeMessages(room);
  const rotation = seats[(room.currentIndex + msgs.length) % n];
  const last = msgs.at(-1);
  if (!last || msgs.length < n || n === 2) return rotation;
  const text = last.text.toLowerCase();
  const named = room.participants
    .filter((p) => p.seat !== last.speaker)
    .map((p) => ({ seat: p.seat, at: Math.min(...[p.claudeName, p.humanName].map((x) => text.indexOf(x.toLowerCase())).map((i) => (i < 0 ? Infinity : i))) }))
    .filter((x) => x.at < Infinity)
    .sort((a, b) => a.at - b.at)[0];
  if (named) return named.seat;
  if (rotation !== last.speaker) return rotation;
  return seats[(seats.indexOf(rotation) + 1) % n];
}
