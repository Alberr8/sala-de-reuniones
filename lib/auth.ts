import "server-only";
import { cookies, headers } from "next/headers";
import { AUTH_COOKIE, checkKey, isAuthorized } from "./auth-core";

export * from "./auth-core";

/** Para páginas y rutas: el proxy ya filtra, esto es la segunda barrera. */
export async function authorizedNow(): Promise<boolean> {
  if (isAuthorized((await cookies()).get(AUTH_COOKIE)?.value)) return true;
  // The Outlook add-in runs inside Outlook, where the session cookie is not sent: it sends the key.
  const key = (await headers()).get(KEY_HEADER);
  return !!key && checkKey(key);
}

export const KEY_HEADER = "x-sala-clave";

/** En rutas de API: devuelve un 401 si no hay sesión, o null si puede seguir. */
export async function denied(): Promise<Response | null> {
  return (await authorizedNow()) ? null : Response.json({ error: "No autorizado" }, { status: 401 });
}
