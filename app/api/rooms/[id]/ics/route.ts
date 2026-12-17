import { denied } from "@/lib/auth";
import { getRoom, saveRoom } from "@/lib/store";
import { buildIcs } from "@/lib/ics";
import { publicOrigin } from "@/lib/origin";
import { validDate, validMinutes } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST {start, minutes}: guarda la hora de la reunión en la sala y devuelve
 * la convocatoria (.ics) con el enlace a la sala, para abrirla en Outlook.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const room = getRoom((await params).id);
  if (!room) return Response.json({ error: "Sala no encontrada" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { start?: string; minutes?: number };
  const start = validDate(body.start ?? room.scheduledAt);
  if (!start) return Response.json({ error: "Falta la fecha y hora de la reunión" }, { status: 400 });
  const minutes = validMinutes(body.minutes ?? room.durationMin) ?? (room.format === "daily" ? 15 : 30);

  room.scheduledAt = start;
  room.durationMin = minutes;
  saveRoom(room);

  const ics = buildIcs({
    uid: room.id,
    title: room.title,
    description: room.description,
    url: `${publicOrigin(req)}/rooms/${room.id}`,
    start: new Date(start),
    minutes,
    lang: room.lang,
  });
  const name = room.title.replace(/[^\p{L}\p{N} _-]+/gu, "").trim().slice(0, 60) || "reunion";
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="sala.ics"; filename*=UTF-8''${encodeURIComponent(name)}.ics`,
    },
  });
}
