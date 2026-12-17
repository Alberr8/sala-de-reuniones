"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Room, RoomEvent, RoomMessage, Seat } from "@/lib/types";
import { AGREEMENT_MARK } from "@/lib/types";
import { t } from "@/lib/i18n";
import { isDaily } from "@/lib/daily";
import { teamsText } from "@/lib/teams";
import RoomStage from "./RoomStage";
import SeatEditor from "./SeatEditor";
import OutlookDialog from "./OutlookDialog";
import { slotLabel } from "@/lib/dates";
import { seatStyle } from "@/lib/seats";

type Tab = "conversation" | "minutes" | "decisions";
interface Draft { id: string; seat: Seat; text: string }

/** Hide a trailing (possibly half-typed) agreement mark while streaming. */
function visibleDraft(text: string) {
  const i = text.lastIndexOf("[");
  if (i >= 0 && AGREEMENT_MARK.startsWith(text.slice(i).trimEnd())) return text.slice(0, i);
  return text;
}

const statusTone: Record<string, string> = {
  not_started: "bg-paper-2 text-ink-soft",
  running: "bg-moss/15 text-moss",
  paused: "bg-robo-gold-soft text-robo-gold",
  ended: "bg-ink/10 text-ink",
};

export default function RoomView({ initialRoom, demo }: { initialRoom: Room; demo: boolean }) {
  const [room, setRoom] = useState<Room>(initialRoom);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tab, setTab] = useState<Tab>("conversation");
  const [writeAs, setWriteAs] = useState<string>(initialRoom.participants[0].humanName);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(true);
  const [editing, setEditing] = useState<Seat | null>(null);
  const [outlook, setOutlook] = useState(false);
  const router = useRouter();
  const daily = isDaily(room);

  async function duplicate() {
    setBusy(true);
    const res = await fetch(`/api/rooms/${room.id}/duplicate`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { id?: string };
    setBusy(false);
    if (res.ok && data.id) router.push(`/rooms/${data.id}`);
  }
  const scrollRef = useRef<HTMLDivElement>(null);
  const s = t(room.lang);

  // Remember who I am in this room (each human uses their own browser).
  useEffect(() => {
    const saved = localStorage.getItem(`sala:${room.id}:as`);
    if (saved && room.participants.some((p) => p.humanName === saved)) setWriteAs(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id]);

  // Live updates from the server.
  useEffect(() => {
    const es = new EventSource(`/api/rooms/${room.id}/stream`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (ev) => {
      const e = JSON.parse(ev.data) as RoomEvent;
      if (e.type === "room") {
        setRoom(e.room);
        setDraft((d) => {
          if (!d) return d;
          const a = e.room.activity;
          const stillSpeaking = a.kind === "speaking" && a.messageId === d.id;
          return stillSpeaking ? d : null;
        });
      } else if (e.type === "delta") {
        setDraft((d) => (d && d.id === e.messageId ? { ...d, text: d.text + e.text } : { id: e.messageId, seat: e.seat, text: e.text }));
      }
    };
    return () => es.close();
  }, [room.id]);

  // Follow the conversation if the reader is near the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || tab !== "conversation") return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) el.scrollTop = el.scrollHeight;
  }, [room.messages.length, draft?.text, room.activity, tab]);

  async function control(body: object) {
    setBusy(true);
    await fetch(`/api/rooms/${room.id}/control`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await fetch(`/api/rooms/${room.id}/message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: writeAs, text }),
    });
    if (res.ok) setText("");
  }

  const p = (seat: Seat) => room.participants.find((x) => x.seat === seat) ?? room.participants[0];
  const mySeat: Seat = room.participants.find((x) => x.humanName === writeAs)?.seat ?? "A";
  const decisions = useMemo(
    () => room.minutes.flatMap((m) => m.decisions.map((d) => ({ ...d, agendaIndex: m.agendaIndex, point: m.title }))),
    [room.minutes],
  );
  const working = room.activity.kind !== "idle";
  const pausing = room.status === "paused" && working;

  const primary =
    room.status === "not_started"
      ? { label: s.start, action: "start" }
      : room.status === "paused"
        ? { label: s.resume, action: "start" }
        : room.status === "running"
          ? { label: s.pause, action: "pause" }
          : null;

  // Group conversation by agenda point.
  const groups = useMemo(() => {
    const out: { index: number; messages: RoomMessage[] }[] = [];
    for (const m of room.messages) {
      const last = out.at(-1);
      if (last && last.index === m.agendaIndex) last.messages.push(m);
      else out.push({ index: m.agendaIndex, messages: [m] });
    }
    return out;
  }, [room.messages]);

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="pattern-band border-b border-line bg-paper/90 px-6 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1">
            <Link href="/" className="text-xs uppercase tracking-[0.2em] text-crimson hover:underline">← {s.back}</Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-3">
              <h1 className="truncate font-serif text-2xl">{room.title}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[room.status]}`}>{s.status[room.status]}</span>
              {daily && <span className="rounded-full border border-gold/50 bg-gold-soft px-2.5 py-0.5 text-xs font-medium">🗓️ {s.daily}</span>}
              {room.scheduledAt && <span className="rounded-full border border-line bg-white/70 px-2.5 py-0.5 text-xs" suppressHydrationWarning>{s.scheduled(slotLabel(room.scheduledAt, room.lang))}</span>}
              {demo && <span title={s.demoHint} className="rounded-full border border-moss/40 bg-moss/10 px-2.5 py-0.5 text-xs text-moss">{s.demo}</span>}
              {!connected && <span className="text-xs text-crimson">● …</span>}
            </div>
            {room.description && <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{room.description}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-2 flex overflow-hidden rounded-full border border-line text-xs" role="group" aria-label="Idioma">
              {(["es", "en"] as const).map((l) => (
                <button key={l} onClick={() => control({ action: "lang", lang: l })} className={`px-3 py-1.5 ${room.lang === l ? "bg-ink text-white" : "bg-white/60 text-ink-soft hover:bg-paper-2"}`}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            {room.status !== "ended" && room.status !== "not_started" && (
              <>
                <button disabled={busy || room.pendingAction !== null} onClick={() => control({ action: "next" })} className="rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2 disabled:opacity-40">
                  {s.next} →
                </button>
                <button disabled={busy || room.pendingAction !== null} onClick={() => control({ action: "end" })} className="rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2 disabled:opacity-40">
                  {s.end}
                </button>
              </>
            )}
            {room.status === "ended" && (
              <button disabled={busy} onClick={duplicate} className={daily ? "rounded-full bg-crimson px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-crimson-dark disabled:opacity-50" : "rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2 disabled:opacity-50"}>
                {daily ? `${s.nextDaily} →` : `⧉ ${s.duplicate}`}
              </button>
            )}
            <button onClick={() => setEditing(mySeat)} className="rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2" title={s.editClaudes}>
              ✎ {s.editClaudes}
            </button>
            <button onClick={() => setOutlook(true)} className="rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2">
              📅 {s.outlook}
            </button>
            <a href={`/api/rooms/${room.id}/export`} className="rounded-full border border-line bg-white/70 px-4 py-2 text-sm hover:bg-paper-2">
              ⤓ {s.export}
            </a>
            {primary && (
              <button
                disabled={busy || pausing}
                onClick={() => control({ action: primary.action })}
                className={`rounded-full px-5 py-2 text-sm font-medium text-white shadow-sm transition disabled:opacity-60 ${primary.action === "pause" ? "bg-ink hover:bg-ink/85" : "bg-crimson hover:bg-crimson-dark"}`}
              >
                {primary.action === "pause" ? "❚❚ " : "▶ "}
                {pausing ? s.pausing : primary.label}
              </button>
            )}
          </div>
        </div>
        {room.lastError && <p className="mt-3 rounded-lg bg-crimson/10 px-3 py-2 text-sm text-crimson">{room.lastError}</p>}
      </header>

      {/* Body */}
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Left: illustration */}
        <section className="hidden min-h-0 flex-col border-r border-line bg-gradient-to-b from-paper to-paper-2/60 p-4 lg:flex">
          <div className="min-h-0 flex-1">
            <RoomStage room={room} />
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs">
            {room.participants.map((x) => (
              <span key={x.seat} className="inline-flex items-center gap-1">
              <button
                onClick={() => control({ action: "presence", seat: x.seat, present: !x.humanPresent })}
                className={`rounded-full border px-3 py-1 ${seatStyle[x.seat].border} ${x.humanPresent ? "bg-white/80" : "bg-transparent text-ink-soft"}`}
                title="Cambiar presencia"
              >
                <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${x.humanPresent ? "bg-moss" : "bg-line"}`} />
                {x.humanName} · {x.humanPresent ? s.present : s.absent}
              </button>
              <button onClick={() => setEditing(x.seat)} title={s.editSeat(x.claudeName)} aria-label={s.editSeat(x.claudeName)} className={`rounded-full border px-2 py-1 ${seatStyle[x.seat].border} bg-white/80 hover:bg-white`}>✎</button>
              </span>
            ))}
          </div>
        </section>

        {/* Right: tabs */}
        <section className="flex min-h-0 flex-col">
          <nav className="flex gap-1 border-b border-line px-4 pt-3" role="tablist">
            {([
              ["conversation", s.conversation],
              ["minutes", `${s.minutes} (${room.minutes.length}/${room.agenda.length} ${room.lang === "en" ? "points" : "puntos"})`],
              ["decisions", `${s.decisions}${decisions.length ? ` (${decisions.length})` : ""}`],
            ] as [Tab, string][]).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`-mb-px rounded-t-lg border border-b-0 px-4 py-2 text-sm transition ${tab === k ? "border-line bg-white font-medium" : "border-transparent text-ink-soft hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-white px-5 py-5">
            {tab === "conversation" && (
              <div className="space-y-4">
                {room.carryOver && room.carryOver.items.length > 0 && <CarryOverPanel room={room} />}
                {groups.length === 0 && !draft && room.activity.kind === "idle" && <p className="py-10 text-center text-ink-soft">{s.noMessages}</p>}
                {groups.map((g) => (
                  <div key={`${g.index}-${g.messages[0].id}`} className="space-y-3">
                    <PointDivider label={`${s.point} ${g.index + 1}`} title={room.agenda[g.index]} />
                    {g.messages.map((m) => <Message key={m.id} m={m} room={room} />)}
                  </div>
                ))}
                {draft && (
                  <>
                    {groups.at(-1)?.index !== room.currentIndex && <PointDivider label={`${s.point} ${room.currentIndex + 1}`} title={room.agenda[room.currentIndex]} />}
                    <Message m={{ id: draft.id, ts: "", agendaIndex: room.currentIndex, speaker: draft.seat, authorName: p(draft.seat).claudeName, text: visibleDraft(draft.text) }} room={room} typing />
                  </>
                )}
                {room.activity.kind === "thinking" && (
                  <p className={`flex items-center gap-2 text-sm ${seatStyle[room.activity.seat].text}`}>
                    <span className={`inline-block h-2 w-2 animate-pulse rounded-full ${seatStyle[room.activity.seat].dot}`} />
                    {p(room.activity.seat).claudeName} {s.thinking}
                  </p>
                )}
                {room.activity.kind === "secretary" && <p className="text-sm italic text-ink-soft">✍︎ {s.secretary}</p>}
                {room.activity.kind === "closing" && <p className="text-sm italic text-ink-soft">✍︎ {s.closing}</p>}
                {room.status === "ended" && room.activity.kind === "idle" && (
                  <div className="flex flex-col items-center gap-2 pt-4 text-center">
                    <PointDivider label={s.meetingEnded} title="✓" />
                    {room.finalMinutes && (
                      <button onClick={() => setTab("minutes")} className="rounded-full bg-crimson px-4 py-1.5 text-sm font-medium text-white hover:bg-crimson-dark">
                        {s.seeFinal} →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "minutes" && (
              <div className="space-y-6">
              <FinalMinutesCard room={room} busy={busy} onGenerate={() => control({ action: "final" })} onNextDaily={duplicate} />
              <ol className="space-y-4">
                {room.agenda.map((title, i) => {
                  const m = room.minutes.find((x) => x.agendaIndex === i);
                  const current = i === room.currentIndex && room.status !== "ended";
                  return (
                    <li key={i} className={`rounded-xl border p-4 ${m ? "border-line" : current ? "border-crimson/40 bg-crimson/5" : "border-dashed border-line"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-lg">{i + 1}. {title}</h3>
                        <span className="shrink-0 text-xs text-ink-soft">{m ? `✓ ${s.closedBy[m.closedBy]}` : current ? s.current : s.pending}</span>
                      </div>
                      {m && (
                        <>
                          <p className="mt-2 text-sm leading-relaxed">{m.summary}</p>
                          {m.decisions.length > 0 && (
                            <ul className="mt-3 space-y-1 text-sm">
                              {m.decisions.map((d, j) => (
                                <li key={j} className="flex gap-2"><span className="text-moss">◆</span><span>{d.text}{d.owner && <em className="text-ink-soft"> — {d.owner}</em>}</span></li>
                              ))}
                            </ul>
                          )}
                          {m.openQuestions.length > 0 && (
                            <div className="mt-3 text-sm">
                              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{s.openQuestions}</p>
                              <ul className="mt-1 list-disc pl-5 text-ink-soft">{m.openQuestions.map((q, j) => <li key={j}>{q}</li>)}</ul>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
                {room.minutes.length === 0 && <p className="text-center text-sm text-ink-soft">{s.noMinutes}</p>}
              </ol>
              </div>
            )}

            {tab === "decisions" && (
              decisions.length === 0 ? (
                <p className="py-10 text-center text-ink-soft">{s.noDecisions}</p>
              ) : (
                <ol className="space-y-2">
                  {decisions.map((d, i) => (
                    <li key={i} className="flex gap-3 rounded-xl border border-line p-3">
                      <span className="font-serif text-lg text-moss">{i + 1}</span>
                      <div className="text-sm">
                        <p>{d.text}</p>
                        <p className="mt-1 text-xs text-ink-soft">
                          {s.point} {d.agendaIndex + 1} · {d.point}{d.owner && ` · ${s.owner}: ${d.owner}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )
            )}
          </div>

          {/* Human input */}
          <form onSubmit={send} className="border-t border-line bg-paper px-4 py-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
              <span>{room.lang === "en" ? "Write as" : "Escribir como"}</span>
              {room.participants.map((x) => (
                <button
                  type="button"
                  key={x.seat}
                  onClick={() => { setWriteAs(x.humanName); localStorage.setItem(`sala:${room.id}:as`, x.humanName); }}
                  className={`rounded-full px-2.5 py-0.5 ${writeAs === x.humanName ? "bg-ink text-white" : "bg-white/70 hover:bg-paper-2"}`}
                >
                  {x.humanName}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                disabled={room.status === "ended"}
                rows={2}
                aria-label={s.writeAs(writeAs)}
                placeholder={`${s.writeAs(writeAs)} — ${s.placeholder}`}
                className="min-h-0 flex-1 resize-none rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-crimson focus:ring-2 focus:ring-crimson/20 disabled:opacity-50"
              />
              <button disabled={!text.trim() || room.status === "ended"} className="self-end rounded-xl bg-crimson px-4 py-2 text-sm font-medium text-white hover:bg-crimson-dark disabled:opacity-40">
                {s.send}
              </button>
            </div>
          </form>
        </section>
      </div>
      {outlook && <OutlookDialog room={room} onClose={() => setOutlook(false)} copy={copyText} />}
      {editing && <SeatEditor key={editing} room={room} initialSeat={editing} me={writeAs} onClose={() => setEditing(null)} />}
    </div>
  );
}

/** Whole-meeting minutes at the top of the Minutes tab. */
/** Clipboard API needs a secure origin (localhost is; http://IP on the LAN is not): fall back to execCommand. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function CarryOverPanel({ room }: { room: Room }) {
  const s = t(room.lang);
  const c = room.carryOver!;
  return (
    <aside className="rounded-xl border border-gold/40 bg-gold-soft/60 px-4 py-3 text-sm">
      <p className="text-xs font-medium uppercase tracking-[0.15em] text-ink-soft">
        ↩ {s.carryOver} <span className="normal-case tracking-normal">· {c.fromTitle}</span>
      </p>
      <ul className="mt-1.5 space-y-0.5">
        {c.items.map((x, i) => <li key={i} className="flex gap-2"><span className="text-gold">◆</span><span>{x}</span></li>)}
      </ul>
    </aside>
  );
}

function FinalMinutesCard({ room, busy, onGenerate, onNextDaily }: { room: Room; busy: boolean; onGenerate: () => void; onNextDaily: () => void }) {
  const [copied, setCopied] = useState(false);
  const daily = isDaily(room);
  const s = t(room.lang);
  const f = room.finalMinutes;
  const closing = room.activity.kind === "closing";
  const ended = room.status === "ended";

  if (!ended) {
    return <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-soft">📋 {daily ? s.dailyPending : s.finalPending}</p>;
  }
  if (closing) {
    return (
      <div className="rounded-2xl border border-crimson/30 bg-crimson/5 px-5 py-4 text-sm italic text-crimson">
        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-crimson" />
        {s.closing}
      </div>
    );
  }
  if (!f) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-crimson/40 px-5 py-4 text-sm">
        <span className="text-ink-soft">{s.finalMissing}</span>
        <button disabled={busy} onClick={onGenerate} className="rounded-full bg-crimson px-4 py-1.5 font-medium text-white hover:bg-crimson-dark disabled:opacity-50">
          {s.generateFinal}
        </button>
      </div>
    );
  }
  return (
    <article className="rounded-2xl border border-line bg-paper/60 p-5 shadow-[0_1px_0_#e5dac8]">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-serif text-2xl">{daily ? s.dailyReport : s.finalMinutes}</h3>
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <span>{s.writtenWith(f.pointsCovered, room.agenda.length)}</span>
          <button
            onClick={async () => { if (await copyText(teamsText(room))) { setCopied(true); setTimeout(() => setCopied(false), 2000); } }}
            className="rounded-full border border-robo-navy/30 bg-robo-navy-soft px-3 py-1 font-medium text-robo-navy hover:bg-white"
          >
            {copied ? s.copied : `⧉ ${s.copyTeams}`}
          </button>
          <button disabled={busy} onClick={onGenerate} className="rounded-full border border-line bg-white/70 px-3 py-1 hover:bg-paper-2 disabled:opacity-50" title={s.regenerate}>
            ↻ {s.regenerate}
          </button>
        </div>
      </header>

      <section className="mt-4">
        <h4 className="text-xs font-medium uppercase tracking-[0.15em] text-crimson">{daily ? s.dailySummary : s.executiveSummary}</h4>
        <p className="mt-1.5 font-serif text-[1.05rem] leading-relaxed">{f.executiveSummary}</p>
      </section>

      <section className="mt-5">
        <h4 className="text-xs font-medium uppercase tracking-[0.15em] text-crimson">{daily ? s.commitments : s.nextSteps}</h4>
        {f.nextSteps.length === 0 ? (
          <p className="mt-1.5 text-sm text-ink-soft">{daily ? s.noCommitments : s.noNextSteps}</p>
        ) : (
          <table className="mt-2 w-full text-left text-sm">
            <thead className="text-xs text-ink-soft">
              <tr className="border-b border-line">
                <th className="py-1.5 pr-2 font-normal">#</th>
                <th className="py-1.5 pr-3 font-normal">{room.lang === "en" ? "Action" : "Acción"}</th>
                <th className="py-1.5 pr-3 font-normal">{s.owner}</th>
                <th className="py-1.5 font-normal">{s.due}</th>
              </tr>
            </thead>
            <tbody>
              {f.nextSteps.map((n, i) => (
                <tr key={i} className="border-b border-line/60 align-top last:border-0">
                  <td className="py-2 pr-2 font-serif text-moss">{i + 1}</td>
                  <td className="py-2 pr-3">{n.action}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{n.owner || <span className="text-ink-soft">—</span>}</td>
                  <td className="py-2 whitespace-nowrap">{n.due || <span className="text-ink-soft">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {f.openIssues.length > 0 && (
        <section className="mt-5">
          <h4 className="text-xs font-medium uppercase tracking-[0.15em] text-crimson">{daily ? s.blockers : s.openIssues}</h4>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-ink-soft">
            {f.openIssues.map((q, i) => <li key={i}>{q}</li>)}
          </ul>
        </section>
      )}

      {daily && (
        <footer className="mt-5 flex justify-end border-t border-line pt-4">
          <button disabled={busy} onClick={onNextDaily} className="rounded-full bg-crimson px-4 py-1.5 text-sm font-medium text-white hover:bg-crimson-dark disabled:opacity-50">
            {s.nextDaily} →
          </button>
        </footer>
      )}
    </article>
  );
}

function PointDivider({ label, title }: { label: string; title: string }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs uppercase tracking-[0.15em] text-ink-soft">{label} · <span className="normal-case tracking-normal">{title}</span></span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

function Message({ m, room, typing }: { m: RoomMessage; room: Room; typing?: boolean }) {
  const s = t(room.lang);
  if (m.speaker === "human") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-line bg-paper px-4 py-2.5 text-sm">
          <p className="mb-0.5 text-xs font-medium text-crimson">{m.authorName} <span className="font-normal text-ink-soft">· {s.human}</span></p>
          <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
        </div>
      </div>
    );
  }
  if (m.speaker === "system") return <p className="text-center text-xs text-ink-soft">{m.text}</p>;
  const st = seatStyle[m.speaker];
  const p = room.participants.find((x) => x.seat === m.speaker) ?? room.participants[0];
  return (
    <div className="flex gap-3">
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${st.soft} ${st.text} text-sm font-bold`} aria-hidden>
        {m.speaker}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs">
          <span className={`font-semibold ${st.text}`}>{m.authorName}</span>
          <span className="text-ink-soft"> · {p.claudeRole}</span>
        </p>
        <p className={`mt-0.5 whitespace-pre-wrap text-sm leading-relaxed ${typing ? "caret" : ""}`}>{m.text}</p>
        {(m.agreed || m.interrupted) && (
          <p className="mt-1 text-xs text-ink-soft">
            {m.agreed && <span className="text-moss">✓ {s.agreed}</span>}
            {m.interrupted && <span>✂ {s.interrupted}</span>}
          </p>
        )}
      </div>
    </div>
  );
}
