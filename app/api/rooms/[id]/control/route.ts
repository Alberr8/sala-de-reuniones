import { NextResponse } from "next/server";
import type { Seat } from "@/lib/types";
import { denied } from "@/lib/auth";
import { getRoom, saveRoom } from "@/lib/store";
import { interruptTurn, kick } from "@/lib/runner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body =
  | { action: "start" | "pause" | "next" | "end" | "final" }
  | { action: "lang"; lang: "es" | "en" }
  | { action: "presence"; seat: Seat; present: boolean };

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const room = getRoom((await params).id);
  if (!room) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });
  const body = (await req.json()) as Body;

  switch (body.action) {
    case "start": // also resumes a paused meeting
      if (room.status === "ended") return NextResponse.json({ error: "La reunión ya terminó" }, { status: 409 });
      room.status = "running";
      room.lastError = null;
      saveRoom(room);
      kick(room.id);
      break;
    case "pause":
      // The turn being written finishes; the loop stops after it.
      if (room.status === "running") {
        room.status = "paused";
        saveRoom(room);
      }
      break;
    case "next":
      if (room.status === "ended" || room.status === "not_started") break;
      room.pendingAction = "next";
      saveRoom(room);
      interruptTurn(room.id);
      kick(room.id);
      break;
    case "end":
      if (room.status === "ended") break;
      if (room.status === "not_started") {
        room.status = "ended";
        saveRoom(room);
        break;
      }
      room.pendingAction = "end";
      saveRoom(room);
      interruptTurn(room.id);
      kick(room.id);
      break;
    case "final": // (re)write the final minutes of an ended meeting
      if (room.status !== "ended") return NextResponse.json({ error: "La reunión aún no ha terminado" }, { status: 409 });
      if (room.activity.kind !== "idle") break;
      room.finalMinutes = null;
      saveRoom(room);
      kick(room.id);
      break;
    case "lang":
      room.lang = body.lang === "en" ? "en" : "es";
      saveRoom(room);
      break;
    case "presence": {
      const p = room.participants.find((x) => x.seat === body.seat);
      if (p) p.humanPresent = !!body.present;
      saveRoom(room);
      break;
    }
    default:
      return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
