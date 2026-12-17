import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import { createRoom, newId } from "@/lib/store";
import { seedDaily } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Crea una daily de ejemplo (datos inventados) para enseñar el formato. */
export async function POST() {
  const no = await denied();
  if (no) return no;
  const room = seedDaily(newId());
  createRoom(room);
  return NextResponse.json({ id: room.id });
}
