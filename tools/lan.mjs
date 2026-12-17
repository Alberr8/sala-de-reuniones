#!/usr/bin/env node
// Abre la sala a la red local (para que entre tu compañero) solo si hay clave de acceso.
//   node tools/lan.mjs dev     → next dev   -H 0.0.0.0
//   node tools/lan.mjs start   → next start -H 0.0.0.0 (antes: npm run build)
// Argumentos extra se pasan a next (p. ej. `npm run dev:lan -- -p 3001`).
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [mode = "dev", ...extra] = process.argv.slice(2);
if (mode !== "dev" && mode !== "start") {
  console.error(`Modo desconocido "${mode}". Usa dev o start.`);
  process.exit(1);
}

/** Lee SALA_CLAVE como lo haría Next: primero el entorno, luego .env.local. */
function readKey() {
  if (process.env.SALA_CLAVE?.trim()) return process.env.SALA_CLAVE.trim();
  const file = path.join(root, ".env.local");
  if (!existsSync(file)) return "";
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*SALA_CLAVE\s*=\s*(.*)\s*$/);
    if (m) return m[1].replace(/^(['"])(.*)\1$/, "$2").trim();
  }
  return "";
}

const key = readKey();
if (key.length < 8) {
  console.error(
    [
      "",
      "✗ No abro la sala a la red sin clave de acceso.",
      "",
      "  Añade a .env.local una clave de al menos 8 caracteres:",
      "    SALA_CLAVE=<tu clave>   (una frase que solo sepáis los dos)",
      "",
      "  Luego vuelve a ejecutar este comando y pásale la clave a tu compañero",
      "  por un canal privado (Teams, en persona), no en el mismo mensaje que el enlace.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

const port = (() => {
  const i = extra.findIndex((a) => a === "-p" || a === "--port");
  return i >= 0 && extra[i + 1] ? extra[i + 1] : process.env.PORT || "3000";
})();
const ips = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === "IPv4" && !n.internal && !n.address.startsWith("169.254."))
  .map((n) => n.address);

console.log("");
console.log("✓ Clave de acceso configurada. Tu compañero puede entrar en:");
for (const ip of ips) console.log(`    http://${ip}:${port}`);
console.log("  (Si no le carga, el firewall del portátil bloquea la entrada: eso solo lo puede abrir IT.)");
console.log("");

const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const child = spawn(process.execPath, [nextBin, mode, "-H", "0.0.0.0", ...extra], {
  cwd: root,
  stdio: "inherit",
  // Links that leave the app (Outlook invitations) point to the LAN address, not to localhost.
  env: { ...process.env, SALA_PUBLIC_URL: process.env.SALA_PUBLIC_URL || (ips[0] ? `http://${ips[0]}:${port}` : "") },
});
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
