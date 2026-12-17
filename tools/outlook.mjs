#!/usr/bin/env node
// Puente https para el complemento de Outlook «Reunión con Claude».
// Outlook solo carga complementos por https: este puente escucha en https://localhost:3443
// y reenvía todo a la sala que ya está en marcha (npm run dev o dev:lan, puerto 3000).
// Así hay un solo servidor y una sola copia de las salas.
//
//   npm run outlook                 → https://localhost:3443 → http://127.0.0.1:3000
//   npm run outlook -- 3001         → reenvía al puerto 3001
//
// Usa el certificado de desarrollo de Office (~/.office-addin-dev-certs). Si no existe, explica
// cómo crearlo: es un paso único y Windows pide confirmarlo (no hacen falta permisos de administrador).
import https from "node:https";
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const PORT = 3443;
const target = Number(process.argv[2] || process.env.PORT || 3000);
const dir = process.env.SALA_CERT_DIR || path.join(homedir(), ".office-addin-dev-certs");
const certFile = path.join(dir, "localhost.crt");
const keyFile = path.join(dir, "localhost.key");

if (!existsSync(certFile) || !existsSync(keyFile)) {
  console.error(
    [
      "",
      "✗ Falta el certificado https de desarrollo de Office.",
      "",
      "  Créalo una vez con:",
      "    npx office-addin-dev-certs install",
      "",
      "  Windows te pedirá confirmar que confías en el certificado «Developer CA for",
      "  Microsoft Office Add-ins»: solo sirve para https://localhost en este ordenador.",
      "  Luego vuelve a ejecutar: npm run outlook",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

const server = https.createServer({ cert: readFileSync(certFile), key: readFileSync(keyFile) }, (req, res) => {
  const headers = { ...req.headers, "x-forwarded-host": req.headers.host ?? `localhost:${PORT}`, "x-forwarded-proto": "https" };
  const up = http.request({ host: "127.0.0.1", port: target, method: req.method, path: req.url, headers }, (r) => {
    res.writeHead(r.statusCode ?? 502, r.headers);
    r.pipe(res);
  });
  up.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`La sala no responde en http://127.0.0.1:${target}. Arráncala antes con npm run dev (o dev:lan).`);
  });
  req.pipe(up);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("");
  console.log(`✓ Complemento de Outlook servido en https://localhost:${PORT} → sala en http://127.0.0.1:${target}`);
  console.log("");
  console.log("  Para añadirlo a Outlook (una sola vez):");
  console.log(`    1. Descarga el manifiesto: https://localhost:${PORT}/outlook/manifest.xml`);
  console.log("    2. En Outlook: Obtener complementos → Mis complementos → Agregar complemento personalizado → Agregar desde archivo.");
  console.log("    3. Abre o crea una reunión: verás el botón «Reunión con Claude».");
  console.log("");
  console.log("  Deja esta ventana abierta mientras uses el botón.");
});
