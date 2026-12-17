"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DAILY_AGENDA, dailyTitle } from "@/lib/daily";

interface PForm {
  humanName: string;
  claudeName: string;
  claudeRole: string;
  contextText: string;
  files: File[];
}

const emptyP = (): PForm => ({ humanName: "", claudeName: "", claudeRole: "", contextText: "", files: [] });

const input =
  "w-full rounded-lg border border-line bg-white px-3 py-2 outline-none transition focus:border-crimson focus:ring-2 focus:ring-crimson/20";

export default function NewRoom() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [lang, setLang] = useState<"es" | "en">("es");
  const [agenda, setAgenda] = useState<string[]>(["", ""]);
  const [format, setFormat] = useState<"meeting" | "daily">("meeting");

  // /rooms/new?format=daily (from the home page) opens with the daily preset.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("format") === "daily") chooseFormat("daily");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseFormat(next: "meeting" | "daily") {
    setFormat(next);
    const untouched = agenda.every((a) => !a.trim()) || [DAILY_AGENDA.es, DAILY_AGENDA.en].some((d) => d.join("|") === agenda.join("|"));
    if (next === "daily" && untouched) setAgenda([...DAILY_AGENDA[lang]]);
    if (next === "meeting" && untouched) setAgenda(["", ""]);
  }
  const [ps, setPs] = useState<[PForm, PForm]>([emptyP(), emptyP()]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setP = (i: 0 | 1, patch: Partial<PForm>) =>
    setPs((prev) => {
      const next: [PForm, PForm] = [prev[0], prev[1]];
      next[i] = { ...prev[i], ...patch };
      return next;
    });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const fd = new FormData();
    fd.set(
      "room",
      JSON.stringify({
        title,
        description,
        lang,
        format,
        agenda: agenda.map((a) => a.trim()).filter(Boolean),
        participants: ps.map(({ files: _f, ...rest }) => rest),
      }),
    );
    ps[0].files.forEach((f) => fd.append("files_A", f));
    ps[1].files.forEach((f) => fd.append("files_B", f));
    const res = await fetch("/api/rooms", { method: "POST", body: fd });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "No se pudo crear la sala");
    router.push(`/rooms/${data.id}`);
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/" className="text-sm text-ink-soft hover:text-crimson">← Salas</Link>
      <h1 className="mt-2 font-serif text-4xl">{format === "daily" ? "Nueva daily" : "Nueva sala"}</h1>

      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Formato">
        {([
          ["daily", "🗓️ Daily de sincronización", "Cada día, 5 minutos: qué está hecho, qué toca hoy y qué bloquea. Turnos cortos y un parte listo para Teams."],
          ["meeting", "📋 Reunión con agenda", "Una reunión de trabajo con tu propia agenda. Acta por punto y acta final con próximos pasos."],
        ] as const).map(([k, label, hint]) => (
          <button
            type="button"
            role="radio"
            aria-checked={format === k}
            key={k}
            onClick={() => chooseFormat(k)}
            className={`rounded-2xl border-2 p-4 text-left transition ${format === k ? "border-crimson bg-white shadow-sm" : "border-line bg-white/50 hover:border-gold"}`}
          >
            <span className="block font-serif text-lg">{label}</span>
            <span className="mt-1 block text-sm text-ink-soft">{hint}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-8 space-y-8">
        <section className="space-y-4 rounded-2xl border border-line bg-white/60 p-6">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Título</span>
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={format === "daily" ? dailyTitle("Daily SFMC × Creatividad", lang) : "Lanzamiento campaña Navidad"} required />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Descripción</span>
            <textarea className={input} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="¿Para qué es esta reunión?" />
          </label>
          <div className="flex items-center gap-3 text-sm">
            <span className="font-medium">Idioma de la reunión</span>
            {(["es", "en"] as const).map((l) => (
              <button
                type="button"
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-3 py-1 ${lang === l ? "bg-ink text-white" : "bg-paper-2 text-ink-soft"}`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white/60 p-6">
          <h2 className="font-serif text-2xl">Agenda</h2>
          <ol className="mt-4 space-y-2">
            {agenda.map((a, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-6 text-right font-serif text-ink-soft">{i + 1}.</span>
                <input
                  className={input}
                  value={a}
                  onChange={(e) => setAgenda(agenda.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={`Punto ${i + 1}`}
                />
                <button
                  type="button"
                  aria-label="Quitar punto"
                  onClick={() => setAgenda(agenda.filter((_, j) => j !== i))}
                  disabled={agenda.length === 1}
                  className="rounded-lg px-2 py-1 text-ink-soft hover:bg-paper-2 disabled:opacity-30"
                >
                  ✕
                </button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setAgenda([...agenda, ""])} className="mt-3 text-sm font-medium text-crimson hover:underline">
            + Añadir punto
          </button>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {([0, 1] as const).map((i) => {
            const p = ps[i];
            const blue = i === 0;
            return (
              <section key={i} className={`space-y-3 rounded-2xl border-2 bg-white/60 p-6 ${blue ? "border-robo-navy/30" : "border-robo-gold/30"}`}>
                <h2 className="flex items-center gap-2 font-serif text-2xl">
                  <span className={`inline-block h-3 w-3 rounded-full ${blue ? "bg-robo-navy" : "bg-robo-gold"}`} />
                  Participante {blue ? "A" : "B"}
                </h2>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Nombre del humano</span>
                  <input className={input} value={p.humanName} onChange={(e) => setP(i, { humanName: e.target.value })} placeholder={blue ? "Alberto" : "Lucía"} required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Nombre de su Claude</span>
                  <input className={input} value={p.claudeName} onChange={(e) => setP(i, { claudeName: e.target.value })} placeholder={blue ? "Claude de Alberto" : "Claude de Lucía"} required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Rol</span>
                  <input className={input} value={p.claudeRole} onChange={(e) => setP(i, { claudeRole: e.target.value })} placeholder={blue ? "SFMC / automatizaciones" : "Diseño y contenido"} required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Contexto (solo lo verá su Claude)</span>
                  <textarea className={input} rows={6} value={p.contextText} onChange={(e) => setP(i, { contextText: e.target.value })} placeholder="Lo que sabes de tu proyecto: datos, plazos, restricciones…" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Ficheros de contexto (.md, .txt, .pdf · máx. 10 MB)</span>
                  <input
                    type="file"
                    multiple
                    accept=".md,.txt,.pdf,text/markdown,text/plain,application/pdf"
                    onChange={(e) => setP(i, { files: Array.from(e.target.files ?? []) })}
                    className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-ink hover:file:bg-line"
                  />
                  {p.files.length > 0 && (
                    <ul className="mt-2 text-xs text-ink-soft">
                      {p.files.map((f) => (
                        <li key={f.name}>📄 {f.name} · {(f.size / 1024).toFixed(0)} KB</li>
                      ))}
                    </ul>
                  )}
                </label>
              </section>
            );
          })}
        </div>

        {error && <p className="rounded-lg bg-crimson/10 px-4 py-2 text-crimson">{error}</p>}
        <div className="flex justify-end">
          <button disabled={saving} className="rounded-full bg-crimson px-6 py-3 font-medium text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-60">
            {saving ? "Creando…" : "Crear sala"}
          </button>
        </div>
      </form>
    </main>
  );
}
