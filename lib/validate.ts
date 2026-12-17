/** Small input checks shared by API routes. */

export function validDate(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const d = new Date(x);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function validMinutes(x: unknown): number | null {
  const n = Number(x);
  return Number.isFinite(n) && n >= 5 && n <= 480 ? Math.round(n) : null;
}
