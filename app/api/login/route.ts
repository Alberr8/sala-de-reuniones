import { NextResponse } from "next/server";
import { AUTH_COOKIE, AUTH_MAX_AGE, accessKey, checkKey, tokenFor } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { clave } → cookie de sesión de 30 días. */
export async function POST(req: Request) {
  const key = accessKey();
  if (!key) return NextResponse.json({ ok: true });

  let clave = "";
  try {
    const body = (await req.json()) as { clave?: unknown };
    clave = typeof body?.clave === "string" ? body.clave.trim() : "";
  } catch {
    // cuerpo vacío o no JSON: cuenta como clave incorrecta
  }

  if (!checkKey(clave)) {
    // Frena a quien pruebe claves a lo loco.
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "Clave incorrecta" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, tokenFor(key), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_MAX_AGE,
  });
  return res;
}

/** DELETE → cierra la sesión. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
