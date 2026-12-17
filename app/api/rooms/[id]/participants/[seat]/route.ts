import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import { getRoom, newId, removeUpload, saveRoom, saveUpload } from "@/lib/store";
import { filesFrom, uploadError } from "@/lib/uploads";
import type { Seat } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CONTEXT_CHARS = 60_000;

/**
 * Edita un asiento (su humano y su Claude). multipart/form-data:
 *   "data"  = JSON { humanName, claudeName, claudeRole, contextText, removeFiles: string[] }
 *   "files" = ficheros nuevos (.md/.txt/.pdf)
 * Solo con la reunión parada: un cambio de contexto a mitad de turno no tendría sentido.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; seat: string }> }) {
  const no = await denied();
  if (no) return no;
  const { id, seat } = await params;
  if (seat !== "A" && seat !== "B") return NextResponse.json({ error: "Asiento no válido" }, { status: 400 });
  const room = getRoom(id);
  if (!room) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });

  if (room.status === "ended") {
    return NextResponse.json({ error: "La reunión ya terminó: ya no se puede cambiar el contexto." }, { status: 409 });
  }
  if (room.status === "running" || room.activity.kind !== "idle") {
    return NextResponse.json({ error: "Pausa la reunión para editar el contexto." }, { status: 409 });
  }

  const form = await req.formData();
  let data: { humanName?: string; claudeName?: string; claudeRole?: string; contextText?: string; removeFiles?: string[] };
  try {
    data = JSON.parse(String(form.get("data") ?? "{}"));
  } catch {
    return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  }

  const humanName = data.humanName?.trim() ?? "";
  const claudeName = data.claudeName?.trim() ?? "";
  const claudeRole = data.claudeRole?.trim() ?? "";
  const contextText = (data.contextText ?? "").trim();
  if (!humanName || !claudeName || !claudeRole) {
    return NextResponse.json({ error: "Rellena tu nombre, el nombre del Claude y su rol." }, { status: 400 });
  }
  if (contextText.length > MAX_CONTEXT_CHARS) {
    return NextResponse.json({ error: `El contexto escrito supera ${MAX_CONTEXT_CHARS.toLocaleString("es-ES")} caracteres: súbelo como fichero.` }, { status: 400 });
  }

  const index = (seat as Seat) === "A" ? 0 : 1;
  const p = room.participants[index];
  const other = room.participants[1 - index];
  // Los mensajes humanos se identifican por el nombre: tienen que ser distintos.
  if (humanName.toLocaleLowerCase() === other.humanName.toLocaleLowerCase()) {
    return NextResponse.json({ error: `«${humanName}» ya es el otro participante. Usa un nombre distinto.` }, { status: 400 });
  }

  const added = filesFrom(form, "files");
  const bad = uploadError(added);
  if (bad) return NextResponse.json({ error: bad }, { status: 400 });

  const remove = new Set(Array.isArray(data.removeFiles) ? data.removeFiles : []);
  for (const f of p.files.filter((f) => remove.has(f.id))) removeUpload(room.id, f);
  const files = p.files.filter((f) => !remove.has(f.id));
  for (const f of added) files.push(saveUpload(room.id, f.name, Buffer.from(await f.arrayBuffer())));

  const contextChanged = contextText !== p.contextText || remove.size > 0 || added.length > 0;
  const before = p.humanName;
  Object.assign(p, { humanName, claudeName, claudeRole, contextText, files });

  if (room.status !== "not_started") {
    const en = room.lang === "en";
    const what = contextChanged
      ? en ? `${humanName} updated the context of ${claudeName}.` : `${humanName} ha actualizado el contexto de ${claudeName}.`
      : en ? `${humanName} edited the details of ${claudeName}.` : `${humanName} ha cambiado los datos de ${claudeName}.`;
    room.messages.push({
      id: newId(),
      ts: new Date().toISOString(),
      agendaIndex: room.currentIndex,
      speaker: "system",
      authorName: before,
      text: what,
    });
  }
  saveRoom(room);
  return NextResponse.json({ ok: true });
}
