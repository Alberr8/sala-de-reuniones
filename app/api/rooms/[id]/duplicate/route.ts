import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import { createRoom, getRoom, newId, readUpload, saveUpload } from "@/lib/store";
import { carryOverItems, dailyTitle, isDaily } from "@/lib/daily";
import type { Participant, Room } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Crea una sala nueva con los mismos participantes, contextos y ficheros.
 * En una daily es «la siguiente daily»: título con la fecha de hoy y lo pendiente de esta.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const src = getRoom((await params).id);
  if (!src) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });

  const id = newId();
  const participants = src.participants.map((p): Participant => ({
    ...p,
    humanPresent: true,
    files: p.files.flatMap((f) => {
      try {
        return [saveUpload(id, f.name, readUpload(src.id, f))];
      } catch {
        return []; // fichero que ya no está en disco: se omite
      }
    }),
  })) as [Participant, Participant];

  const daily = isDaily(src);
  const items = daily ? carryOverItems(src) : [];
  const now = new Date().toISOString();
  const room: Room = {
    id,
    title: daily ? dailyTitle(src.title, src.lang) : `${src.title} (${src.lang === "en" ? "copy" : "copia"})`,
    description: src.description,
    format: src.format ?? "meeting",
    carryOver: items.length ? { fromRoomId: src.id, fromTitle: src.title, items } : null,
    agenda: [...src.agenda],
    participants,
    status: "not_started",
    lang: src.lang,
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
  return NextResponse.json({ id });
}
