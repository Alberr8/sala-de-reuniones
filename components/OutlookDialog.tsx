"use client";

import { useEffect, useRef, useState } from "react";
import type { Room } from "@/lib/types";
import { t } from "@/lib/i18n";
import { nextWorkingSlot, toLocalInput } from "@/lib/dates";

/**
 * «Llevar a Outlook»: elige día y hora, descarga la convocatoria (.ics) con el
 * enlace a la sala y ábrela en Outlook. Guarda la hora en la sala.
 */
export default function OutlookDialog({ room, onClose, copy }: { room: Room; onClose: () => void; copy: (text: string) => Promise<boolean> }) {
  const s = t(room.lang);
  const ref = useRef<HTMLDialogElement>(null);
  const [when, setWhen] = useState(toLocalInput(room.scheduledAt ? new Date(room.scheduledAt) : nextWorkingSlot()));
  const [minutes, setMinutes] = useState(room.durationMin ?? (room.format === "daily" ? 15 : 30));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function download() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/rooms/${room.id}/ics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start: new Date(when).toISOString(), minutes }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return setError(data.error ?? "Error");
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `${room.title.replace(/[^\p{L}\p{N} _-]+/gu, "").trim() || "reunion"}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/40">
      <div className="pattern-band px-6 py-4">
        <h2 className="font-serif text-2xl">{s.outlookTitle}</h2>
        <p className="mt-1 text-sm text-ink-soft">{s.outlookHint}</p>
      </div>
      <div className="space-y-4 px-6 py-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">{s.when}</span>
            <input id="ol-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="w-full rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-crimson focus:ring-2 focus:ring-crimson/20" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">{s.length}</span>
            <select id="ol-minutes" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full rounded-lg border border-line bg-white px-3 py-2 outline-none focus:border-crimson">
              {[15, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} {s.minutesShort}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="rounded-lg bg-crimson/10 px-3 py-2 text-sm text-crimson">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={busy || !when} onClick={download} className="rounded-full bg-crimson px-5 py-2 text-sm font-medium text-white hover:bg-crimson-dark disabled:opacity-50">
            📅 {s.downloadIcs}
          </button>
          <button
            onClick={async () => { if (await copy(`${window.location.origin}/rooms/${room.id}`)) { setCopied(true); setTimeout(() => setCopied(false), 2000); } }}
            className="rounded-full border border-line bg-white px-4 py-2 text-sm hover:bg-paper-2"
          >
            {copied ? s.copied : `🔗 ${s.copyLink}`}
          </button>
          <button onClick={() => ref.current?.close()} className="ml-auto rounded-full px-4 py-2 text-sm text-ink-soft hover:bg-paper-2">{s.close2}</button>
        </div>
        <p className="border-t border-line pt-3 text-xs text-ink-soft">{s.outlookAddin}</p>
      </div>
    </dialog>
  );
}
