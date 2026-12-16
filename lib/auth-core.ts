import { createHash, timingSafeEqual } from "node:crypto";

// Sin dependencias de Next: lo usa también proxy.ts.
/**
 * Clave de acceso compartida (SALA_CLAVE en .env.local).
 * Sin clave configurada la app queda abierta, pero entonces `npm run dev`
 * solo escucha en 127.0.0.1 y `npm run dev:lan` se niega a arrancar.
 */
export const AUTH_COOKIE = "sala_auth";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

export function accessKey(): string | null {
  const k = process.env.SALA_CLAVE?.trim();
  return k ? k : null;
}

export function authEnabled(): boolean {
  return accessKey() !== null;
}

/** Valor de la cookie: hash de la clave, nunca la clave. Cambiar la clave invalida las sesiones. */
export function tokenFor(key: string): string {
  return createHash("sha256").update(`sala-de-reuniones:${key}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function isAuthorized(cookieValue: string | undefined): boolean {
  const key = accessKey();
  if (!key) return true;
  return !!cookieValue && safeEqual(cookieValue, tokenFor(key));
}

export function checkKey(input: string): boolean {
  const key = accessKey();
  if (!key) return true;
  return safeEqual(tokenFor(input), tokenFor(key));
}
