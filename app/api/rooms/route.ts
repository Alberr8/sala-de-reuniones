import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import { createRoom, listRooms, newId, saveUpload } from "@/lib/store";
import type { Participant, Room, Seat } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED = /\.(md|txt|pdf)$/i;

export async function GET() {
  const no = await denied();
  if (no) return no;
  return NextResponse.json(
    listRooms().map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      status: r.status,
      agendaCount: r.agenda.length,
      minutesCount: r.minutes.length,
      participants: r.participants.map((p) => ({ humanName: p.humanName, claudeName: p.claudeName, claudeRole: p.claudeRole })),
      updatedAt: r.updatedAt,
    })),
  );
}

/** multipart/form-data: "room" = JSON, files under "files_A" / "files_B". */
export async function POST(req: Request) {
  const no = await denied();
  if (no) return no;
  const form = await req.formData();
  let body: {
    title?: string;
    description?: string;
    agenda?: string[];
    lang?: "es" | "en";
    participants?: Array<Pick<Participant, "humanName" | "claudeName" | "claudeRole" | "contextText">>;
  };
  try {
    body = JSON.parse(String(form.get("room") ?? "{}"));
  } catch {
    return NextResponse.json({ error: "Datos de la sala no válidos" }, { status: 400 });
  }
  const title = body.title?.trim();
  const agenda = (body.agenda ?? []).map((a) => a.trim()).filter(Boolean);
  const ps = body.participants ?? [];
  if (!title) return NextResponse.json({ error: "Falta el título" }, { status: 400 });
  if (!agenda.length) return NextResponse.json({ error: "La agenda necesita al menos un punto" }, { status: 400 });
  if (ps.length !== 2 || ps.some((p) => !p.humanName?.trim() || !p.claudeName?.trim() || !p.claudeRole?.trim())) {
    return NextResponse.json({ error: "Rellena nombre, Claude y rol de los dos participantes" }, { status: 400 });
  }

  const id = newId();
  const seats: Seat[] = ["A", "B"];
  const uploads = seats.map((seat) =>
    form.getAll(`files_${seat}`).filter((f): f is File => typeof f !== "string" && f.size > 0),
  );
  for (const f of uploads.flat()) {
    if (!ALLOWED.test(f.name)) return NextResponse.json({ error: `Tipo de fichero no admitido: ${f.name} (usa .md, .txt o .pdf)` }, { status: 400 });
    if (f.size > MAX_FILE_BYTES) return NextResponse.json({ error: `${f.name} supera 10 MB` }, { status: 400 });
  }

  const participants: Participant[] = [];
  for (const [i, seat] of seats.entries()) {
    const files = [];
    for (const f of uploads[i]) files.push(saveUpload(id, f.name, Buffer.from(await f.arrayBuffer())));
    participants.push({
      seat,
      humanName: ps[i].humanName.trim(),
      humanPresent: true,
      claudeName: ps[i].claudeName.trim(),
      claudeRole: ps[i].claudeRole.trim(),
      contextText: (ps[i].contextText ?? "").trim(),
      files,
    });
  }

  const now = new Date().toISOString();
  const room: Room = {
    id,
    title,
    description: body.description?.trim() ?? "",
    agenda,
    participants: [participants[0], participants[1]],
    status: "not_started",
    lang: body.lang === "en" ? "en" : "es",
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
