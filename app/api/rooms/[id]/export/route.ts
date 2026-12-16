import { getRoom } from "@/lib/store";
import { denied } from "@/lib/auth";
import { toMarkdown } from "@/lib/markdown";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = await denied();
  if (no) return no;
  const room = getRoom((await params).id);
  if (!room) return new Response("Sala no encontrada", { status: 404 });
  const slug = room.title.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  return new Response(toMarkdown(room), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="acta-${slug || room.id}.md"`,
    },
  });
}
