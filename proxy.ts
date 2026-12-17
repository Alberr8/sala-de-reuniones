import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, checkKey, isAuthorized } from "@/lib/auth-core";

/**
 * Puerta de entrada: si hay SALA_CLAVE, nada pasa sin la cookie de sesión.
 * Las páginas redirigen a /login; la API responde 401.
 * Las rutas y páginas vuelven a comprobarlo (lib/auth.ts), por si acaso.
 */
export async function proxy(req: NextRequest) {
  if (isAuthorized(req.cookies.get(AUTH_COOKIE)?.value)) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
    // The Outlook add-in sends the key in a header (no cookies inside Outlook).
    const key = req.headers.get("x-sala-clave");
    if (key && checkKey(key)) return NextResponse.next();
    if (key) await new Promise((r) => setTimeout(r, 800)); // same brake as a wrong login
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const url = req.nextUrl.clone();
  const next = req.nextUrl.pathname + req.nextUrl.search;
  url.pathname = "/login";
  url.search = "";
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // outlook/: the add-in's own files (manifest, panel, icons). They hold no room data.
  matcher: ["/((?!login$|api/login$|outlook/|_next/static|_next/image|favicon\\.ico).*)"],
};
