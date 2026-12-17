"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Crea una daily de ejemplo (datos inventados) y la abre: lo más rápido para enseñar la app. */
export default function SampleDailyButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch("/api/rooms/sample", { method: "POST" });
        const data = (await res.json().catch(() => ({}))) as { id?: string };
        if (res.ok && data.id) router.push(`/rooms/${data.id}`);
        else setBusy(false);
      }}
      className="rounded-full px-4 py-2.5 text-sm font-medium text-ink-soft underline-offset-4 hover:text-crimson hover:underline disabled:opacity-50"
    >
      {busy ? "Preparando…" : "Ver una daily de ejemplo →"}
    </button>
  );
}
