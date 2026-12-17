import Link from "next/link";
import { redirect } from "next/navigation";
import { authorizedNow } from "@/lib/auth";
import { listRooms } from "@/lib/store";
import { isDemo } from "@/lib/claude";
import { t } from "@/lib/i18n";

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
      <header className="pattern-band mb-10 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line px-8 py-8">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-crimson">Sala de reuniones</p>
          <h1 className="mt-1 font-serif text-4xl">Tus salas</h1>
          <p className="mt-2 max-w-xl text-ink-soft">
            Dos Claudes, cada uno con el contexto de su dueño, siguen una agenda y salen con acta y decisiones. Tú miras y puedes intervenir.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {demo && (
            <span title={s.demoHint} className="rounded-full border border-moss/40 bg-moss/10 px-3 py-1 text-xs font-medium text-moss">
              {s.demo}
            </span>
          )}
          <Link href="/rooms/new" className="rounded-full bg-crimson px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-crimson-dark">
            + Nueva sala
          </Link>
        </div>
      </header>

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
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[r.status]}`}>{s.status[r.status]}</span>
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
