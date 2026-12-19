"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DAILY_AGENDA, dailyTitle } from "@/lib/daily";
import { MAX_PARTICIPANTS, MIN_PARTICIPANTS, SEATS } from "@/lib/types";
import { seatStyle } from "@/lib/seats";
import { agendaFromText, meetingPeople, parseIcs } from "@/lib/ics";
import { slotLabel } from "@/lib/dates";

const EXAMPLES = [
  ["Alberto", "SFMC / automatizaciones"],
  ["Lucía", "Diseño y contenido"],
  ["Marta", "Datos y segmentación"],
  ["Javier", "Calidad y producción"],
  ["Sara", "Legal"],
  ["Pablo", "Cuenta y cliente"],
];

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
    const q = new URLSearchParams(window.location.search);
    const l = q.get("lang") === "en" ? "en" : "es";
    if (l === "en") setLang("en");
    if (q.get("format") === "daily") chooseFormat("daily", l);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseFormat(next: "meeting" | "daily", forLang: "es" | "en" = lang) {
    setFormat(next);
    const untouched = agenda.every((a) => !a.trim()) || [DAILY_AGENDA.es, DAILY_AGENDA.en].some((d) => d.join("|") === agenda.join("|"));
    if (next === "daily" && untouched) setAgenda([...DAILY_AGENDA[forLang]]);
    if (next === "meeting" && untouched) setAgenda(["", ""]);
  }
  const [ps, setPs] = useState<PForm[]>([emptyP(), emptyP()]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [slot, setSlot] = useState<{ at: string; minutes: number | null } | null>(null);
  const [imported, setImported] = useState<string | null>(null);

  /** An Outlook meeting saved as .ics fills in title, time, agenda and people. */
  async function importIcs(file: File | undefined) {
    if (!file) return;
    setError(null);
    const m = parseIcs(await file.text());
    if (!m) return setError("Ese fichero no parece una reunión de calendario (.ics).");
    if (m.title) setTitle(m.title);
    const plain = m.description.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/https?:\/\//i.test(l) && !/^(?:[-•*·]|\d+[.)])\s/.test(l));
    if (plain.length) setDescription(plain.slice(0, 3).join(" ").slice(0, 400));
    const points = agendaFromText(m.description);
    if (points.length && format === "meeting") setAgenda(points);
    const people = meetingPeople(m);
    if (people.length) {
      setPs((prev) => {
        const next = people.map((name, i) => ({ ...(prev[i] ?? emptyP()), humanName: name, claudeName: `Claude de ${name.split(" ")[0]}` }));
        while (next.length < MIN_PARTICIPANTS) next.push(emptyP());
        return next;
      });
    }
    if (m.start) setSlot({ at: m.start.toISOString(), minutes: m.end ? Math.round((m.end.getTime() - m.start.getTime()) / 60000) : null });
    setImported(`${file.name} · ${people.length} ${people.length === 1 ? "persona" : "personas"}${m.start ? ` · ${slotLabel(m.start.toISOString(), lang)}` : ""}`);
  }

  const setP = (i: number, patch: Partial<PForm>) => setPs((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));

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
        scheduledAt: slot?.at ?? null,
        durationMin: slot?.minutes ?? null,
        agenda: agenda.map((a) => a.trim()).filter(Boolean),
        participants: ps.map(({ files: _f, ...rest }) => rest),
      }),
    );
    ps.forEach((p, i) => p.files.forEach((f) => fd.append(`files_${SEATS[i]}`, f)));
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

      <label className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-gold/70 bg-gold-soft/50 px-4 py-3 text-sm">
        <span className="font-medium">📅 ¿Ya está en Outlook?</span>
        <span className="text-ink-soft">Guarda la reunión como .ics (Archivo → Guardar como → iCalendar) y elígela aquí: se rellenan el título, la hora, la agenda y las personas.</span>
        <input type="file" accept=".ics,text/calendar" onChange={(e) => importIcs(e.target.files?.[0])} className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-ink hover:file:bg-paper-2" />
        {imported && <span className="w-full text-moss">✓ Importada: {imported}</span>}
      </label>

      <form onSubmit={submit} className="mt-8 space-y-8">
        <section className="space-y-4 rounded-2xl border border-line bg-white/60 p-6">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Título</span>
            <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={format === "daily" ? dailyTitle("Daily lanzamiento Navidad", lang) : "Lanzamiento campaña Navidad"} required />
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

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl">Participantes ({ps.length})</h2>
            <p className="text-sm text-ink-soft">De {MIN_PARTICIPANTS} a {MAX_PARTICIPANTS}. Cada uno trae su Claude, que solo ve su propio contexto.</p>
          </div>
          <button type="button" onClick={() => setPs([...ps, emptyP()])} disabled={ps.length >= MAX_PARTICIPANTS} className="rounded-full border border-crimson/40 px-4 py-2 text-sm font-medium text-crimson hover:bg-crimson/5 disabled:opacity-40">
            + Añadir participante
          </button>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {ps.map((p, i) => {
            const seat = SEATS[i];
            const st = seatStyle[seat];
            const [exName, exRole] = EXAMPLES[i];
            return (
              <section key={i} className={`space-y-3 rounded-2xl border-2 bg-white/60 p-6 ${st.border}`}>
                <h2 className="flex items-center gap-2 font-serif text-2xl">
                  <span className={`inline-block h-3 w-3 rounded-full ${st.dot}`} />
                  <span className="flex-1">Participante {seat}</span>
                  {ps.length > MIN_PARTICIPANTS && (
                    <button type="button" aria-label={`Quitar participante ${seat}`} onClick={() => setPs(ps.filter((_, j) => j !== i))} className="rounded-lg px-2 py-1 font-sans text-base text-ink-soft hover:bg-paper-2">✕</button>
                  )}
                </h2>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Nombre del humano</span>
                  <input className={input} value={p.humanName} onChange={(e) => setP(i, { humanName: e.target.value })} placeholder={exName} required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Nombre de su Claude</span>
                  <input className={input} value={p.claudeName} onChange={(e) => setP(i, { claudeName: e.target.value })} placeholder={`Claude de ${exName}`} required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Rol</span>
                  <input className={input} value={p.claudeRole} onChange={(e) => setP(i, { claudeRole: e.target.value })} placeholder={exRole} required />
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
