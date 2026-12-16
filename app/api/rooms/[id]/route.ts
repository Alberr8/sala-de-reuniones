import { NextResponse } from "next/server";
import { denied } from "@/lib/auth";
import { getRoom } from "@/lib/store";
import { isDemo } from "@/lib/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const room = getRoom((await params).id);
  if (!room) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });
  return NextResponse.json({ room, demo: isDemo() });
}
