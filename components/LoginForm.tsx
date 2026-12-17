"use client";

import { useState } from "react";

export default function LoginForm({ next }: { next: string }) {
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!clave.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (!res.ok) {
        setError(res.status === 401 ? "Clave incorrecta." : "No se ha podido entrar. Prueba otra vez.");
        setBusy(false);
        return;
      }
      // Recarga completa para que el servidor vea la cookie nueva.
      window.location.assign(next);
    } catch {
      setError("No hay conexión con la sala.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Clave de acceso</span>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 outline-none focus:border-crimson"
        />
      </label>
      {error && <p className="text-sm text-crimson-dark">{error}</p>}
      <button
        type="submit"
        disabled={busy || !clave.trim()}
        className="w-full rounded-full bg-crimson px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-50"
      >
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
