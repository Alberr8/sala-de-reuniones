import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, isAuthorized } from "@/lib/auth-core";

/**
 * Puerta de entrada: si hay SALA_CLAVE, nada pasa sin la cookie de sesión.
 * Las páginas redirigen a /login; la API responde 401.
 * Las rutas y páginas vuelven a comprobarlo (lib/auth.ts), por si acaso.
 */
export function proxy(req: NextRequest) {
  if (isAuthorized(req.cookies.get(AUTH_COOKIE)?.value)) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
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
  matcher: ["/((?!login$|api/login$|_next/static|_next/image|favicon\\.ico).*)"],
};
