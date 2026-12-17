import { authEnabled } from "@/lib/auth-core";

export const dynamic = "force-dynamic";

/** Para el panel de Outlook: ¿hay que pedir la clave de acceso? No revela nada más. */
export function GET() {
  return Response.json({ keyRequired: authEnabled() });
}
