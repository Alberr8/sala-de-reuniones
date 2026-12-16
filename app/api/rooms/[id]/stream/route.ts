import { getRoom, subscribe } from "@/lib/store";
import { denied } from "@/lib/auth";
import type { RoomEvent } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-Sent Events: a room snapshot on every change + text deltas while a Claude speaks. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const { id } = await params;
  const room = getRoom(id);
  if (!room) return new Response("Sala no encontrada", { status: 404 });

  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (e: RoomEvent) => {
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`));
        } catch {
          cleanup();
        }
      };
      send({ type: "room", room });
      const unsub = subscribe(id, send);
      const ping = setInterval(() => {
        try {
          controller.enqueue(enc.encode(`: ping\n\n`));
        } catch {
          cleanup();
        }
      }, 15000);
      cleanup = () => {
        clearInterval(ping);
        unsub();
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try { controller.close(); } catch {}
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
