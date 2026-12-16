"use client";

import type { Participant, Room, Seat } from "@/lib/types";

/*
 * Isometric meeting room, pure SVG. Geometry (viewBox 600×540):
 *   floor diamond  top (300,250) right (540,388) bottom (300,526) left (60,388)
 *   left wall      plane x ↦ (1, -0.577) from (60,178)   → matrix(1,-0.577,0,1,60,178)
 *   right wall     plane x ↦ (1,  0.577) from (300,40)   → matrix(1, 0.577,0,1,300,40)
 * Anything drawn inside a wall group uses flat local coordinates (x 0..240, y 0..210).
 */

const LEFT_WALL = "matrix(1,-0.577,0,1,60,178)";
const RIGHT_WALL = "matrix(1,0.577,0,1,300,40)";

const COLORS = {
  A: { main: "#3d7dd8", dark: "#2c5fa8", light: "#8fb6ee", eye: "#b8ecff", chair: "#2f3b52" },
  B: { main: "#e8833a", dark: "#bf6424", light: "#f6b884", eye: "#ffe6b0", chair: "#4a3b33" },
};

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export default function MeetingRoom({ room }: { room: Room }) {
  const a = room.activity;
  const speaking = (s: Seat) => a.kind === "speaking" && a.seat === s;
  const thinking = (s: Seat) => a.kind === "thinking" && a.seat === s;
  const closing = a.kind === "closing";
  const secretary = a.kind === "secretary" || closing;
  const en = room.lang === "en";
  const ended = room.status === "ended";

  return (
    <svg viewBox="0 0 600 540" className="room-svg h-full w-full" role="img" aria-label={en ? "Meeting room" : "Sala de reuniones"}>
      <defs>
        <linearGradient id="floor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2bf98" />
          <stop offset="1" stopColor="#c99a6d" />
        </linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7c99b" />
          <stop offset="1" stopColor="#fbe6c8" />
        </linearGradient>
        <linearGradient id="tableTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d29a68" />
          <stop offset="1" stopColor="#b17846" />
        </linearGradient>
        <radialGradient id="glowA"><stop offset="0" stopColor={COLORS.A.main} stopOpacity=".45" /><stop offset="1" stopColor={COLORS.A.main} stopOpacity="0" /></radialGradient>
        <radialGradient id="glowB"><stop offset="0" stopColor={COLORS.B.main} stopOpacity=".45" /><stop offset="1" stopColor={COLORS.B.main} stopOpacity="0" /></radialGradient>
        <clipPath id="floorClip"><polygon points="300,250 540,388 300,526 60,388" /></clipPath>
      </defs>

      {/* ---------- Walls ---------- */}
      <polygon points="60,388 300,250 300,40 60,178" fill="#f4e7d4" />
      <polygon points="300,250 540,388 540,178 300,40" fill="#ead8bf" />
      <line x1="300" y1="40" x2="300" y2="250" stroke="#dcc6a8" strokeWidth="1.5" />

      {/* Left wall: garland + whiteboard with the agenda */}
      <g transform={LEFT_WALL}>
        <rect x="0" y="196" width="240" height="14" fill="#d8c1a1" />
        <path d="M8 14 Q 60 30 120 14 T 232 14" fill="none" stroke="#7d6a55" strokeWidth="1" />
        {Array.from({ length: 11 }, (_, i) => {
          const x = 8 + i * 22.4;
          const y = 14 + Math.sin((i / 10) * Math.PI * 2) * 6 + 6;
          return <circle key={i} cx={x} cy={y} r="3" fill={["#f2c14e", "#e86a4f", "#8fc28a", "#f6e3a1"][i % 4]} opacity=".9" />;
        })}

        <Whiteboard room={room} en={en} ended={ended} secretary={secretary} closing={closing} />
        {/* clock, between the board and the corner */}
        <circle cx="206" cy="54" r="17" fill="#fdfaf3" stroke="#7d6a55" strokeWidth="3" />
        <line x1="206" y1="54" x2="206" y2="43" stroke="#2b2420" strokeWidth="2" strokeLinecap="round" />
        <line x1="206" y1="54" x2="214" y2="58" stroke="#2b2420" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Right wall: window */}
      <g transform={RIGHT_WALL}>
        <rect x="0" y="196" width="240" height="14" fill="#cdb393" />
        {/* window sits right of robot B so it is not hidden */}
        <g transform="translate(88 0)">
        <rect x="28" y="34" width="98" height="112" rx="3" fill="#a4835f" />
        <rect x="33" y="39" width="88" height="102" fill="url(#sky)" />
        <path d="M33 118 L50 104 L66 112 L84 96 L102 108 L121 98 L121 141 L33 141 Z" fill="#e3a77c" opacity=".6" />
        <circle cx="96" cy="66" r="10" fill="#fff3d9" opacity=".9" />
        <line x1="77" y1="39" x2="77" y2="141" stroke="#a4835f" strokeWidth="4" />
        <line x1="33" y1="90" x2="121" y2="90" stroke="#a4835f" strokeWidth="4" />
        <rect x="24" y="144" width="106" height="6" rx="2" fill="#b8956f" />
        </g>
      </g>

      {/* ---------- Floor ---------- */}
      <polygon points="300,250 540,388 300,526 60,388" fill="url(#floor)" />
      <g clipPath="url(#floorClip)" stroke="#b98a5e" strokeWidth="1" opacity=".55">
        {Array.from({ length: 13 }, (_, k) => {
          const f = (k + 1) / 14;
          const x = 60 + 240 * f;
          const y = 388 - 138 * f;
          return <line key={k} x1={x} y1={y} x2={x + 260} y2={y + 150} />;
        })}
      </g>
      <polygon points="420,328 500,374 456,400 376,354" fill="#fff6e2" opacity=".28" />

      {/* Rug */}
      <ellipse cx="300" cy="400" rx="185" ry="100" fill="#b4533c" />
      <ellipse cx="300" cy="400" rx="170" ry="91" fill="none" stroke="#f3dcc0" strokeWidth="2" strokeDasharray="6 5" opacity=".8" />

      {/* Plant, back-right corner */}
      <g transform="translate(492 362)">
        <ellipse cx="0" cy="20" rx="20" ry="7" fill="#000" opacity=".12" />
        <path d="M-15 0 L15 0 L11 20 L-11 20 Z" fill="#c8553d" />
        <rect x="-17" y="-4" width="34" height="6" rx="2" fill="#a8432f" />
        <g className="leaf">
          <path d="M0 -4 C -22 -20 -26 -46 -8 -60 C -6 -40 -4 -24 0 -4 Z" fill="#5f7f52" />
          <path d="M0 -4 C 20 -22 30 -44 14 -66 C 10 -44 6 -26 0 -4 Z" fill="#6f9460" />
          <path d="M0 -4 C -4 -30 2 -56 4 -76 C 10 -52 8 -28 0 -4 Z" fill="#4f6d44" />
        </g>
      </g>

      {/* Table shadow */}
      <ellipse cx="300" cy="436" rx="140" ry="44" fill="#000" opacity=".13" />

      {/* ---------- Claudes (behind the table) ---------- */}
      <Robot seat="A" x={238} y={332} speaking={speaking("A")} thinking={thinking("A")} />
      <Robot seat="B" x={362} y={332} speaking={speaking("B")} thinking={thinking("B")} />

      {/* ---------- Table ---------- */}
      <rect x="288" y="368" width="24" height="62" fill="#7a4d2c" />
      <ellipse cx="300" cy="432" rx="46" ry="14" fill="#6a4226" />
      <ellipse cx="300" cy="372" rx="128" ry="70" fill="#8c5a35" />
      <rect x="172" y="360" width="256" height="12" fill="#8c5a35" />
      <ellipse cx="300" cy="360" rx="128" ry="70" fill="url(#tableTop)" />
      <ellipse cx="300" cy="360" rx="112" ry="60" fill="none" stroke="#e2b183" strokeWidth="1" opacity=".5" />

      {/* Things on the table */}
      <Placard x={240} y={346} p={room.participants[0]} color={COLORS.A.main} />
      <Placard x={360} y={346} p={room.participants[1]} color={COLORS.B.main} />
      <g transform="translate(300 334)">
        <path d="M-7 0 L7 0 L6 10 Q0 13 -6 10 Z" fill="#fdfaf3" stroke="#c9b8a2" />
        <path d="M7 3 Q12 4 7 8" fill="none" stroke="#c9b8a2" strokeWidth="1.5" />
        <path className="steam" d="M-2 -3 Q-5 -8 -2 -13" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <path className="steam" style={{ animationDelay: "-1.4s" }} d="M3 -3 Q0 -8 3 -13" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {/* Secretary's notepad */}
      <g transform="translate(300 386)">
        <polygon points="-26,0 4,-14 30,0 0,14" fill="#fdfaf3" stroke="#d9cbb7" />
        <line x1="-14" y1="0" x2="8" y2="-10" stroke="#c9b8a2" />
        <line x1="-8" y1="3" x2="14" y2="-7" stroke="#c9b8a2" />
        <line x1="-2" y1="6" x2="18" y2="-3" stroke="#c9b8a2" />
        <g className={secretary ? "pen" : undefined}>
          <line x1="2" y1="4" x2="20" y2="-12" stroke="#2b2420" strokeWidth="3" strokeLinecap="round" />
          <line x1="2" y1="4" x2="5" y2="1" stroke="#c8553d" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      {/* ---------- Humans (front, seen from behind) ---------- */}
      <Human x={232} y={462} side={-1} p={room.participants[0]} shirt="#4e5f82" hair="#3a2a20" lang={room.lang} />
      <Human x={368} y={462} side={1} p={room.participants[1]} shirt="#9b4f37" hair="#6b3d24" lang={room.lang} />
    </svg>
  );
}

/** Greedy word wrap into at most `max` lines of ~`width` chars, ellipsis on overflow. */
function wrap(text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= width) line = next;
    else {
      if (line) lines.push(line);
      line = word.length > width ? clip(word, width) : word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = clip(`${kept[max - 1]} ${lines[max]}`, width);
    return kept;
  }
  return lines;
}

/** Agenda board on the left wall (local wall coordinates). Kept left of robot A. */
function Whiteboard({ room, en, ended, secretary, closing }: { room: Room; en: boolean; ended: boolean; secretary: boolean; closing: boolean }) {
  const note = closing
    ? en ? "writing final minutes…" : "redactando acta final…"
    : ended ? (en ? "Meeting closed ✓" : "Reunión cerrada ✓")
    : secretary ? (en ? "writing minutes…" : "redactando acta…") : null;
  const bottom = note ? 164 : 176;
  let y = 64;
  const rows: React.ReactNode[] = [];
  let shown = 0;
  for (const [i, item] of room.agenda.entries()) {
    const lines = wrap(item, 22, 2);
    const h = lines.length * 11 + 4;
    if (y + h - 8 > bottom) break;
    const done = room.minutes.some((m) => m.agendaIndex === i);
    const current = i === room.currentIndex && !ended;
    rows.push(
      <g key={i}>
        {current && <rect x="16" y={y - 9} width="118" height={lines.length * 11 + 2} rx="3" fill="#ffe680" opacity=".9" />}
        <text x="19" y={y} fontFamily="system-ui, sans-serif" fontSize="9" fontWeight={current ? 700 : 400} fill={done ? "#a09080" : "#2b2420"}>
          {done ? "✓" : `${i + 1}.`}
        </text>
        {lines.map((l, j) => (
          <text key={j} x="31" y={y + j * 11} fontFamily="system-ui, sans-serif" fontSize="9" fontWeight={current ? 700 : 400} fill={done ? "#a09080" : "#2b2420"} textDecoration={done ? "line-through" : undefined}>
            {l}
          </text>
        ))}
      </g>,
    );
    y += h;
    shown++;
  }
  return (
    <g>
      <rect x="8" y="24" width="134" height="164" rx="4" fill="#9c8670" />
      <rect x="12" y="28" width="126" height="156" rx="2" fill="#fdfcf8" />
      <text x="19" y="46" fontFamily="Georgia, serif" fontSize="13" fill="#2b2420">Agenda</text>
      <text x="131" y="46" textAnchor="end" fontFamily="system-ui, sans-serif" fontSize="9" fill="#8b7b6e">
        {room.minutes.length}/{room.agenda.length}
      </text>
      <line x1="19" y1="51" x2="131" y2="51" stroke="#e5ddd0" />
      {rows}
      {shown < room.agenda.length && (
        <text x="19" y={bottom + 2} fontFamily="system-ui, sans-serif" fontSize="8" fill="#8b7b6e">
          +{room.agenda.length - shown} {en ? "more" : "más"}
        </text>
      )}
      {note && (
        <text x="131" y="178" textAnchor="end" fontFamily="Georgia, serif" fontStyle="italic" fontSize="9" fill={ended && !closing ? "#5f7f52" : "#c8553d"}>
          {note}
        </text>
      )}
      <rect x="34" y="188" width="82" height="5" rx="2" fill="#8a7461" />
      <rect x="46" y="184" width="14" height="4" rx="1.5" fill="#3d7dd8" />
      <rect x="66" y="184" width="14" height="4" rx="1.5" fill="#e8833a" />
      <rect x="86" y="184" width="14" height="4" rx="1.5" fill="#c8553d" />
    </g>
  );
}

function Robot({ seat, x, y, speaking, thinking }: { seat: Seat; x: number; y: number; speaking: boolean; thinking: boolean }) {
  const c = COLORS[seat];
  const face = seat === "A" ? 3 : -3; // look towards the other robot
  const bubbleX = -32;
  const tailX = 0;
  return (
    <g transform={`translate(${x} ${y})`} className={`${speaking ? "speaking" : ""} ${thinking ? "thinking" : ""}`}>
      <ellipse className="glow" cx="0" cy="-70" rx="70" ry="85" fill={`url(#glow${seat})`} />
      {/* chair */}
      <rect x="-36" y="-100" width="72" height="84" rx="16" fill={c.chair} />
      <g className={`bob ${seat === "B" ? "delay" : ""}`}>
        {/* body */}
        <rect x="-30" y="-72" width="60" height="72" rx="16" fill={c.main} />
        <rect x="-30" y="-72" width="60" height="20" rx="10" fill={c.light} opacity=".35" />
        <rect x="-15" y="-52" width="30" height="20" rx="6" fill={c.dark} />
        <circle cx="-6" cy="-42" r="3" fill={c.eye} />
        <circle cx="5" cy="-42" r="3" fill={speaking ? "#ffd166" : c.light} />
        {/* arms */}
        <rect x="-40" y="-64" width="12" height="44" rx="6" fill={c.dark} />
        <rect x="28" y="-64" width="12" height="44" rx="6" fill={c.dark} />
        {/* neck + head */}
        <rect x="-7" y="-80" width="14" height="10" fill={c.dark} />
        <line x1="0" y1="-124" x2="0" y2="-140" stroke={c.dark} strokeWidth="3" />
        <circle className="antenna-tip" cx="0" cy="-143" r="5" fill={speaking || thinking ? "#ffd166" : c.light} />
        <circle cx="-33" cy="-102" r="5" fill={c.dark} />
        <circle cx="33" cy="-102" r="5" fill={c.dark} />
        <rect x="-32" y="-126" width="64" height="48" rx="16" fill={c.main} />
        <rect x="-32" y="-126" width="64" height="14" rx="7" fill={c.light} opacity=".35" />
        <rect x="-25" y="-116" width="50" height="28" rx="11" fill="#1d2430" />
        <g className="eyes">
          <rect x={-14 + face} y="-109" width="8" height="10" rx="4" fill={c.eye} />
          <rect x={6 + face} y="-109" width="8" height="10" rx="4" fill={c.eye} />
        </g>
        <rect className="mouth" x={-6 + face} y="-95" width="12" height="2.5" rx="1.2" fill={c.eye} />
      </g>
      {/* speech bubble */}
      <g className="bubble">
        <rect x={bubbleX} y="-196" width="64" height="30" rx="14" fill="#fff" stroke={c.main} strokeWidth="2" />
        <path d={`M${tailX - 6} -167 L${tailX} -156 L${tailX + 6} -167 Z`} fill="#fff" stroke={c.main} strokeWidth="2" strokeLinejoin="round" />
        <rect x={tailX - 7} y="-169" width="14" height="3" fill="#fff" />
        {thinking ? (
          <g fill={c.main}>
            <circle className="dot" cx={bubbleX + 20} cy="-180" r="3.5" />
            <circle className="dot" cx={bubbleX + 32} cy="-180" r="3.5" />
            <circle className="dot" cx={bubbleX + 44} cy="-180" r="3.5" />
          </g>
        ) : (
          <g fill={c.main}>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} className="mouth" style={{ animationDelay: `${-i * 0.11}s` }} x={bubbleX + 14 + i * 8} y="-187" width="4" height="14" rx="2" />
            ))}
          </g>
        )}
      </g>
    </g>
  );
}

/** Tent card on the table with the Claude's name and role. */
function Placard({ x, y, p, color }: { x: number; y: number; p: Participant; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-50" y="-14" width="100" height="28" rx="4" fill="#fffdf8" stroke={color} strokeWidth="1.5" />
      <rect x="-50" y="-14" width="5" height="28" rx="2" fill={color} />
      <text x="2" y="-2" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="8.5" fontWeight="700" fill="#2b2420">
        {clip(p.claudeName, 20)}
      </text>
      <text x="2" y="9" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="7.5" fill="#6b5d53">
        {clip(p.claudeRole, 24)}
      </text>
    </g>
  );
}

/** A human in the front chair, seen from behind. Empty chair when away. */
function Human({ x, y, side, p, shirt, hair, lang }: { x: number; y: number; side: -1 | 1; p: Participant; shirt: string; hair: string; lang: "es" | "en" }) {
  const en = lang === "en";
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="8" rx="34" ry="10" fill="#000" opacity=".12" />
      {/* chair */}
      <rect x="-4" y="-14" width="8" height="22" fill="#5c4434" />
      <ellipse cx="0" cy="-16" rx="26" ry="9" fill="#6e5240" />
      {p.humanPresent ? (
        <g>
          <path d="M-24 -18 C -24 -46 -16 -56 0 -56 C 16 -56 24 -46 24 -18 Z" fill={shirt} />
          <rect x="-6" y="-62" width="12" height="8" fill="#e8b892" />
          <circle cx="0" cy="-74" r="15" fill="#e8b892" />
          <path d="M-15 -74 C -15 -92 15 -92 15 -74 C 15 -66 12 -62 10 -60 L -10 -60 C -12 -62 -15 -66 -15 -74 Z" fill={hair} />
        </g>
      ) : (
        <path d="M-26 -18 L-26 -58 Q -26 -64 -20 -64 L 20 -64 Q 26 -64 26 -58 L 26 -18 Z" fill="#7a5c48" opacity=".85" />
      )}
      {/* name tag floats outward so it stays over the floor */}
      <g transform={`translate(${side * 76} -50)`}>
        <rect x="-44" y="-9" width="88" height="18" rx="9" fill="#fffdf8" fillOpacity={p.humanPresent ? 1 : 0.75} stroke={p.humanPresent ? "#d9cbb7" : "#b9a893"} strokeDasharray={p.humanPresent ? undefined : "3 3"} />
        <circle cx="-34" cy="0" r="3" fill={p.humanPresent ? "#5f7f52" : "#b9a893"} />
        <text x="4" y="3.5" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="9" fill={p.humanPresent ? "#2b2420" : "#8b7b6e"}>
          {clip(p.humanName, 12)}{p.humanPresent ? "" : en ? " · away" : " · ausente"}
        </text>
      </g>
    </g>
  );
}
