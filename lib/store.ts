import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import type { ContextFile, Room, RoomEvent } from "./types";
import { seedRoom } from "./seed";

const DATA_DIR = path.join(process.cwd(), "data");
const ROOMS_DIR = path.join(DATA_DIR, "rooms");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

/**
 * One in-memory copy of every room, shared by every route handler and the
 * meeting runner (kept on globalThis so it survives Next's dev reloads).
 * Everyone mutates the same object, then calls saveRoom() to persist + broadcast.
 */
interface StoreState {
  rooms: Map<string, Room>;
  loaded: boolean;
  bus: EventEmitter;
}
const g = globalThis as unknown as { __salaStore?: StoreState };
const state: StoreState =
  g.__salaStore ?? (g.__salaStore = { rooms: new Map(), loaded: false, bus: new EventEmitter() });
state.bus.setMaxListeners(100);

function ensureLoaded() {
  if (state.loaded) return;
  fs.mkdirSync(ROOMS_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  for (const f of fs.readdirSync(ROOMS_DIR)) {
    if (!f.endsWith(".json")) continue;
    try {
      const room = JSON.parse(fs.readFileSync(path.join(ROOMS_DIR, f), "utf8")) as Room;
      // After a server restart no runner is alive: a running meeting becomes paused.
      if (room.status === "running") room.status = "paused";
      room.activity = { kind: "idle" };
      room.pendingAction = null;
      state.rooms.set(room.id, room);
    } catch (err) {
      console.error(`No se pudo leer ${f}:`, err);
    }
  }
  if (state.rooms.size === 0) {
    const room = seedRoom(newId());
    state.rooms.set(room.id, room);
    writeRoom(room);
  }
  state.loaded = true;
}

function writeRoom(room: Room) {
  const file = path.join(ROOMS_DIR, `${room.id}.json`);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(room, null, 2));
  fs.renameSync(tmp, file);
}

export function newId() {
  return crypto.randomUUID().slice(0, 8);
}

export function listRooms(): Room[] {
  ensureLoaded();
  return [...state.rooms.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getRoom(id: string): Room | undefined {
  ensureLoaded();
  return state.rooms.get(id);
}

export function createRoom(room: Room) {
  ensureLoaded();
  state.rooms.set(room.id, room);
  saveRoom(room);
}

/** Persist and tell every open browser. */
export function saveRoom(room: Room) {
  room.updatedAt = new Date().toISOString();
  writeRoom(room);
  emit(room.id, { type: "room", room });
}

export function emit(roomId: string, event: RoomEvent) {
  state.bus.emit(roomId, event);
}

export function subscribe(roomId: string, fn: (e: RoomEvent) => void) {
  state.bus.on(roomId, fn);
  return () => state.bus.off(roomId, fn);
}

export function saveUpload(roomId: string, name: string, bytes: Buffer): ContextFile {
  const id = newId();
  const lower = name.toLowerCase();
  const kind: ContextFile["kind"] = lower.endsWith(".pdf") ? "pdf" : "text";
  const dir = path.join(UPLOADS_DIR, roomId);
  fs.mkdirSync(dir, { recursive: true });
  const storedAs = `${id}${kind === "pdf" ? ".pdf" : ".txt"}`;
  fs.writeFileSync(path.join(dir, storedAs), bytes);
  return { id, name, kind, size: bytes.length, storedAs };
}

/** Borra el fichero del disco; si ya no está, no pasa nada. */
export function removeUpload(roomId: string, file: ContextFile) {
  fs.rmSync(path.join(UPLOADS_DIR, roomId, file.storedAs), { force: true });
}

export function readUpload(roomId: string, file: ContextFile): Buffer {
  return fs.readFileSync(path.join(UPLOADS_DIR, roomId, file.storedAs));
}
