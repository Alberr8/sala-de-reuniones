import "server-only";
import { cookies } from "next/headers";
import { AUTH_COOKIE, isAuthorized } from "./auth-core";

export * from "./auth-core";

/** Para páginas y rutas: el proxy ya filtra, esto es la segunda barrera. */
export async function authorizedNow(): Promise<boolean> {
  return isAuthorized((await cookies()).get(AUTH_COOKIE)?.value);
}

/** En rutas de API: devuelve un 401 si no hay sesión, o null si puede seguir. */
export async function denied(): Promise<Response | null> {
  return (await authorizedNow()) ? null : Response.json({ error: "No autorizado" }, { status: 401 });
}
