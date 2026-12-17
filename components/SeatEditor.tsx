"use client";

import { useEffect, useRef, useState } from "react";
import type { Room, Seat } from "@/lib/types";
import { t } from "@/lib/i18n";

const input =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none transition focus:border-crimson focus:ring-2 focus:ring-crimson/20 disabled:bg-paper-2/60";

const seatTone = {
  A: { dot: "bg-robo-navy", ring: "border-robo-navy", text: "text-robo-navy" },
  B: { dot: "bg-robo-gold", ring: "border-robo-gold", text: "text-robo-gold" },
};

/**
 * Ventana para que cada persona edite su asiento: su nombre, su Claude y el contexto que solo
 * ese Claude leerá. Se abre en el asiento de quien está escribiendo en este navegador.
 */
export default function SeatEditor({ room, initialSeat, me, onClose }: { room: Room; initialSeat: Seat; me: string; onClose: () => void }) {
  const s = t(room.lang);
  const [seat, setSeat] = useState<Seat>(initialSeat);
  const p = room.participants[seat === "A" ? 0 : 1];

  const [humanName, setHumanName] = useState(p.humanName);
  const [claudeName, setClaudeName] = useState(p.claudeName);
  const [claudeRole, setClaudeRole] = useState(p.claudeRole);
  const [contextText, setContextText] = useState(p.contextText);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Cambiar de asiento recarga el formulario con sus datos.
  useEffect(() => {
    const q = room.participants[seat === "A" ? 0 : 1];
    setHumanName(q.humanName);
    setClaudeName(q.claudeName);
    setClaudeRole(q.claudeRole);
    setContextText(q.contextText);
    setRemoved(new Set());
    setAdded([]);
    setError(null);
    // Solo al cambiar de asiento: no pisar lo que se está escribiendo si llega una actualización.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seat]);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
  }, []);

  const locked = room.status === "ended" ? s.lockedEnded : room.status === "running" || room.activity.kind !== "idle" ? s.lockedRunning : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (locked || saving) return;
    setSaving(true);
    setError(null);
    const form = new FormData();
    form.set("data", JSON.stringify({ humanName, claudeName, claudeRole, contextText, removeFiles: [...removed] }));
    for (const f of added) form.append("files", f);
    try {
      const res = await fetch(`/api/rooms/${room.id}/participants/${seat}`, { method: "PATCH", body: form });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? s.saveError);
        setSaving(false);
        return;
      }
      // Si he cambiado mi propio nombre, sigo escribiendo como yo.
      if (p.humanName === me && humanName.trim() !== me) localStorage.setItem(`sala:${room.id}:as`, humanName.trim());
      onClose();
    } catch {
      setError(s.saveError);
      setSaving(false);
    }
  }

  const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => { if (e.target === dialogRef.current) onClose(); }}
      className="m-auto w-[min(44rem,calc(100vw-2rem))] rounded-2xl border border-line bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={save} className="flex max-h-[calc(100vh-4rem)] flex-col">
        <header className="pattern-band border-b border-line px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-crimson">{s.editClaudes}</p>
              <h2 className="mt-0.5 font-serif text-2xl">{s.editSeat(p.claudeName)}</h2>
            </div>
            <button type="button" onClick={onClose} aria-label={s.close} className="rounded-full px-2 py-1 text-ink-soft hover:bg-paper-2">✕</button>
          </div>
          <div className="mt-4 flex gap-2" role="tablist">
            {room.participants.map((x) => (
              <button
                type="button"
                role="tab"
                aria-selected={seat === x.seat}
                key={x.seat}
                onClick={() => setSeat(x.seat)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition ${seat === x.seat ? `${seatTone[x.seat].ring} bg-white font-medium` : "border-line text-ink-soft hover:bg-white/70"}`}
              >
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${seatTone[x.seat].dot}`} />
                {x.humanName}
                {x.humanName === me && <span className="text-xs font-normal text-ink-soft">({s.you})</span>}
              </button>
            ))}
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {locked && <p className="rounded-lg border border-gold/40 bg-gold-soft px-3 py-2 text-sm">{locked}</p>}
          <fieldset disabled={!!locked || saving} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-soft">{s.yourName}</span>
                <input className={input} value={humanName} onChange={(e) => setHumanName(e.target.value)} required />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-soft">{s.claudeName}</span>
                <input className={input} value={claudeName} onChange={(e) => setClaudeName(e.target.value)} required />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-ink-soft">{s.claudeRole}</span>
                <input className={input} value={claudeRole} onChange={(e) => setClaudeRole(e.target.value)} required />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-ink-soft">{s.contextLabel}</span>
                <span className={`text-xs ${seatTone[seat].text}`}>🔒 {s.contextHint(claudeName || p.claudeName)}</span>
              </span>
              <textarea className={`${input} font-mono text-[13px] leading-relaxed`} rows={10} value={contextText} onChange={(e) => setContextText(e.target.value)} placeholder={s.contextPlaceholder} />
            </label>

            <div>
              <p className="mb-1 text-xs font-medium text-ink-soft">{s.files}</p>
              <ul className="space-y-1 text-sm">
                {p.files.map((f) => {
                  const gone = removed.has(f.id);
                  return (
                    <li key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-1.5">
                      <span className={gone ? "text-ink-soft line-through" : ""}>📄 {f.name} <span className="text-xs text-ink-soft">· {kb(f.size)}{gone && ` · ${s.toRemove}`}</span></span>
                      <button
                        type="button"
                        onClick={() => setRemoved((r) => { const n = new Set(r); if (n.has(f.id)) n.delete(f.id); else n.add(f.id); return n; })}
                        className="text-xs text-crimson hover:underline"
                      >
                        {gone ? s.undo : s.remove}
                      </button>
                    </li>
                  );
                })}
                {added.map((f, i) => (
                  <li key={`new-${i}`} className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-gold/60 bg-gold-soft/50 px-3 py-1.5">
                    <span>📄 {f.name} <span className="text-xs text-ink-soft">· {kb(f.size)} · {s.isNew}</span></span>
                    <button type="button" onClick={() => setAdded((a) => a.filter((_, j) => j !== i))} className="text-xs text-crimson hover:underline">{s.remove}</button>
                  </li>
                ))}
                {p.files.length === 0 && added.length === 0 && <li className="text-ink-soft">{s.noFiles}</li>}
              </ul>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept=".md,.txt,.pdf,text/markdown,text/plain,application/pdf"
                onChange={(e) => { const fs = Array.from(e.target.files ?? []); setAdded((a) => [...a, ...fs]); e.target.value = ""; }}
                className="hidden"
              />
              <button type="button" onClick={() => fileRef.current?.click()} className="mt-2 text-sm font-medium text-crimson hover:underline">
                + {s.addFiles}
              </button>
            </div>
          </fieldset>
        </div>

        <footer className="flex items-center justify-end gap-3 border-t border-line bg-paper-2/50 px-6 py-3">
          {error && <p className="mr-auto text-sm text-crimson">{error}</p>}
          <button type="button" onClick={onClose} className="rounded-full border border-line bg-white px-4 py-2 text-sm hover:bg-paper-2">{s.cancel}</button>
          <button disabled={!!locked || saving} className="rounded-full bg-crimson px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-crimson-dark disabled:opacity-50">
            {saving ? s.saving : s.save}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
