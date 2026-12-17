import "server-only";

/**
 * The address colleagues use to open a room, for links that leave the app
 * (Outlook invitations). SALA_PUBLIC_URL wins (npm run dev:lan sets it to the
 * LAN address); otherwise the address this request came in on.
 */
export function publicOrigin(req: Request): string {
  const env = process.env.SALA_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (env) return env;
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? new URL(req.url).host;
  const proto = h.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return `${proto}://${host}`;
}
