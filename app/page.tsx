import Link from "next/link";
import { redirect } from "next/navigation";
import { authorizedNow } from "@/lib/auth";
import { listRooms } from "@/lib/store";
import { isDemo } from "@/lib/claude";
import { t } from "@/lib/i18n";
import { seedDaily } from "@/lib/seed";
import { slotLabel } from "@/lib/dates";
import RoomStage from "@/components/RoomStage";
import SampleDailyButton from "@/components/SampleDailyButton";
import type { Room } from "@/lib/types";

/** Static scene for the hero: a daily in progress, the navy Claude talking. */
function heroRoom(): Room {
  const r = seedDaily("hero");
  return {
    ...r,
    status: "running",
    currentIndex: 1,
    minutes: [{ agendaIndex: 0, title: r.agenda[0], summary: "", decisions: [], openQuestions: [], closedBy: "agreement" }],
    activity: { kind: "speaking", seat: "A", messageId: "hero" },
    participants: r.participants.map((p, i) => ({ ...p, humanPresent: i !== 3 })),
  };
}

const VALUE = [
  ["🔒", "Cada uno con su contexto", "Tu Claude solo ve lo de tu equipo; el del otro equipo, lo suyo. Lo que necesitan del otro, se lo preguntan."],
  ["⏱️", "La daily en 5 minutos", "Qué está hecho, qué toca hoy y qué bloquea. Lo que queda pendiente pasa solo a la daily del día siguiente."],
  ["📨", "Parte listo para Teams", "Resumen, compromisos con responsable y bloqueos, para pegar en el canal del equipo con un clic."],
] as const;

export const dynamic = "force-dynamic";

const statusTone: Record<string, string> = {
  not_started: "bg-paper-2 text-ink-soft",
  running: "bg-moss/15 text-moss",
  paused: "bg-robo-gold-soft text-robo-gold",
  ended: "bg-ink/10 text-ink",
};

export default async function Home() {
  if (!(await authorizedNow())) redirect("/login");
  const rooms = listRooms();
  const demo = isDemo();
  const s = t("es");
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <header className="pattern-band mb-8 grid items-center gap-6 overflow-hidden rounded-3xl border border-line px-8 py-8 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm uppercase tracking-[0.2em] text-crimson">Sala de reuniones</p>
            {demo && (
              <span title={s.demoHint} className="rounded-full border border-moss/40 bg-moss/10 px-3 py-0.5 text-xs font-medium text-moss">
                {s.demo}
              </span>
            )}
          </div>
          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            Vuestros Claudes se reúnen.
            <br />
            <span className="text-crimson">Vosotros os quedáis con el parte.</span>
          </h1>
          <p className="mt-4 max-w-lg text-ink-soft">
            Cada persona trae a su Claude con el contexto de su equipo. Se sincronizan entre ellos, siguiendo una agenda, y en
            pocos minutos sale el acta con compromisos, responsables y bloqueos. Vosotros miráis y podéis intervenir cuando queráis.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/rooms/new?format=daily" className="rounded-full bg-crimson px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-crimson-dark">
              + Nueva daily
            </Link>
            <Link href="/rooms/new" className="rounded-full border border-line bg-white/80 px-5 py-2.5 font-medium transition hover:border-gold">
              + Nueva reunión
            </Link>
            <SampleDailyButton />
            <SampleDailyButton lang="en" />
          </div>
        </div>
        <div className="mx-auto h-[340px] w-full max-w-xl sm:h-[420px] lg:max-w-none">
          <RoomStage room={heroRoom()} />
        </div>
      </header>

      <section className="mb-12 grid gap-4 sm:grid-cols-3">
        {VALUE.map(([icon, title, text]) => (
          <div key={title} className="rounded-2xl border border-line bg-white/70 p-5">
            <p className="text-2xl" aria-hidden>{icon}</p>
            <h2 className="mt-2 font-serif text-lg">{title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{text}</p>
          </div>
        ))}
      </section>

      <h2 className="mb-4 font-serif text-2xl">Tus salas</h2>
      {rooms.length === 0 ? (
        <p className="text-ink-soft">No hay salas todavía.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {rooms.map((r) => (
            <li key={r.id}>
              <Link
                href={`/rooms/${r.id}`}
                className="group block h-full rounded-2xl border border-line bg-white/70 p-5 shadow-[0_1px_0_#e5dac8] transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-serif text-xl leading-snug group-hover:text-crimson">{r.title}</h2>
                  <span className="flex shrink-0 gap-1.5">
                    {r.format === "daily" && <span className="rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-xs font-medium">🗓️ Daily</span>}
                    {r.scheduledAt && <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-soft">📅 {slotLabel(r.scheduledAt, r.lang)}</span>}
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[r.status]}`}>{s.status[r.status]}</span>
                  </span>
                </div>
                {r.description && <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{r.description}</p>}
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  {r.participants.map((p, i) => (
                    <span key={p.seat} className={`rounded-full px-2.5 py-1 ${i === 0 ? "bg-robo-navy-soft text-robo-navy" : "bg-robo-gold-soft text-robo-gold"}`}>
                      {p.claudeName} · {p.claudeRole}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-ink-soft">
                  {r.agenda.length} puntos · acta {r.minutes.length}/{r.agenda.length}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
