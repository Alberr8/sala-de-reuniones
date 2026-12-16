#!/usr/bin/env node
/**
 * Gate before every push: node tools/verify.mjs [--quick]
 *   1. Forbidden files (secrets, local data, build output) are not tracked/stageable.
 *   2. No API keys or tokens in any file that would be committed.
 *   3. TypeScript compiles.        (skipped with --quick)
 *   4. Production build succeeds.  (skipped with --quick)
 * Free: never calls the Claude API.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const quick = process.argv.includes("--quick");
let failed = false;
const ok = (m) => console.log(`✓ ${m}`);
const bad = (m) => { console.log(`✗ ${m}`); failed = true; };

// Files git would commit: tracked + untracked-but-not-ignored.
const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
  .split("\n").map((f) => f.trim()).filter(Boolean);

// 1. Forbidden paths
const forbidden = [
  [/^\.env(\..*)?\.local$|^\.env$/, "fichero .env con secretos"],
  [/^data\//, "datos locales de salas o ficheros subidos (data/)"],
  [/^\.next\/|^node_modules\//, "salida de build o dependencias"],
  [/\.(pem|key|p12)$/i, "clave privada"],
];
const hits = files.flatMap((f) => forbidden.filter(([re]) => re.test(f)).map(([, why]) => `${f} → ${why}`));
hits.length ? hits.forEach((h) => bad(h)) : ok("ningún fichero prohibido");

// 2. Secret patterns in text files
const secretPatterns = [
  [/sk-ant-[A-Za-z0-9_-]{10,}/, "clave de Anthropic"],
  [/gh[pousr]_[A-Za-z0-9]{20,}/, "token de GitHub"],
  // A value on the same line, ignoring the "sk-ant-..." placeholder used in docs.
  [/ANTHROPIC_API_KEY[ \t]*=[ \t]*(?!sk-ant-\.\.\.)[^\s#"'`]{8,}/, "ANTHROPIC_API_KEY con valor"],
  [/SALA_CLAVE[ \t]*=[ \t]*[^\s#"'`]{4,}/, "SALA_CLAVE con valor"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "clave privada"],
];
let secretHits = 0;
for (const f of files) {
  if (/\.(png|jpe?g|gif|ico|pdf|woff2?)$/i.test(f) || f === "package-lock.json") continue;
  let text;
  try { text = readFileSync(f, "utf8"); } catch { continue; }
  for (const [re, why] of secretPatterns) {
    if (re.test(text)) { bad(`${f}: posible ${why}`); secretHits++; }
  }
}
if (!secretHits) ok("sin secretos en los ficheros a subir");

// 3–4. Compile + build
const run = (cmd, label) => {
  try {
    execSync(cmd, { stdio: "pipe", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
    ok(label);
  } catch (e) {
    bad(`${label}\n${String(e.stdout ?? "").slice(-2000)}${String(e.stderr ?? "").slice(-1000)}`);
  }
};
if (!quick) {
  run("npx tsc --noEmit", "TypeScript sin errores");
  if (!failed) run("npx next build", "build de producción");
}

console.log(failed ? "\n✗ Verificación fallida: no subir." : `\n✓ All checks passed${quick ? " (quick)" : ""}`);
process.exit(failed ? 1 : 0);
