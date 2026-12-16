import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import crypto from "node:crypto";
import { getRoom, saveRoom } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A human writes in the room. Both Claudes read it on their next turn. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const room = getRoom((await params).id);
  if (!room) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });
  const { author, text } = (await req.json()) as { author?: string; text?: string };
  const clean = text?.trim();
  const who = room.participants.find((p) => p.humanName === author)?.humanName;
  if (!clean || !who) return NextResponse.json({ error: "Mensaje vacío o autor desconocido" }, { status: 400 });
  if (room.status === "ended") return NextResponse.json({ error: "La reunión ya terminó" }, { status: 409 });

  room.messages.push({
    id: crypto.randomUUID().slice(0, 8),
    ts: new Date().toISOString(),
    agendaIndex: Math.min(room.currentIndex, room.agenda.length - 1),
    speaker: "human",
    authorName: who,
    text: clean.slice(0, 4000),
  });
  saveRoom(room);
  return NextResponse.json({ ok: true });
}
