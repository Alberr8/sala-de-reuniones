import "server-only";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED = /\.(md|txt|pdf)$/i;

/** Ficheros no vacíos de un campo multipart. */
export function filesFrom(form: FormData, field: string): File[] {
  return form.getAll(field).filter((f): f is File => typeof f !== "string" && f.size > 0);
}

/** Mensaje de error si algún fichero no vale, o null. */
export function uploadError(files: File[]): string | null {
  for (const f of files) {
    if (!ALLOWED.test(f.name)) return `Tipo de fichero no admitido: ${f.name} (usa .md, .txt o .pdf)`;
    if (f.size > MAX_FILE_BYTES) return `${f.name} supera 10 MB`;
  }
  return null;
}
