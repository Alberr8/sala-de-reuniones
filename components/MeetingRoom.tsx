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
  A: { main: "#2b4c7e", dark: "#1c355c", light: "#8ea9d2", eye: "#d2e4ff", chair: "#3b2b22" },
  B: { main: "#b8862f", dark: "#8a611c", light: "#e6c684", eye: "#fff1cc", chair: "#3b2b22" },
};
const GOLD = "#b08d57";
const GOLD_LIGHT = "#d8b878";
const WALNUT = "#4a2f1f";

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Eight-point star (two squares) centred on (x, y). */
function Star({ x, y, r, stroke, width = 1 }: { x: number; y: number; r: number; stroke: string; width?: number }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth={width}>
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} />
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} transform={`rotate(45 ${x} ${y})`} />
    </g>
  );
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
          <stop offset="0" stopColor="#f1e9dc" />
          <stop offset="1" stopColor="#d9cbb4" />
        </linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9b27a" />
          <stop offset=".55" stopColor="#f6d6a6" />
          <stop offset="1" stopColor="#fbecd2" />
        </linearGradient>
        <linearGradient id="tableTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#74492c" />
          <stop offset="1" stopColor="#4f311e" />
        </linearGradient>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3c587" />
          <stop offset="1" stopColor="#a8803f" />
        </linearGradient>
        <radialGradient id="glowA"><stop offset="0" stopColor={COLORS.A.main} stopOpacity=".45" /><stop offset="1" stopColor={COLORS.A.main} stopOpacity="0" /></radialGradient>
        <radialGradient id="glowB"><stop offset="0" stopColor={COLORS.B.main} stopOpacity=".45" /><stop offset="1" stopColor={COLORS.B.main} stopOpacity="0" /></radialGradient>
        <clipPath id="floorClip"><polygon points="300,250 540,388 300,526 60,388" /></clipPath>
        {/* in right-wall coordinates */}
        <clipPath id="windowClip"><rect x="104" y="14" width="128" height="174" /></clipPath>
      </defs>

      {/* ---------- Walls ---------- */}
      <polygon points="60,388 300,250 300,40 60,178" fill="#f7f0e4" />
      <polygon points="300,250 540,388 540,178 300,40" fill="#ede2cf" />
      <line x1="300" y1="40" x2="300" y2="250" stroke="#dccdb5" strokeWidth="1.5" />

      {/* Left wall: gold lattice, agenda board, world clocks */}
      <g transform={LEFT_WALL}>
        <rect x="0" y="0" width="240" height="2" fill={GOLD} />
        {Array.from({ length: 15 }, (_, i) => (
          <Star key={i} x={8 + i * 16} y={12} r={4.2} stroke={GOLD} width={0.9} />
        ))}
        <rect x="0" y="194" width="240" height="2" fill={GOLD} />
        <rect x="0" y="196" width="240" height="14" fill={WALNUT} />

        <Whiteboard room={room} en={en} ended={ended} secretary={secretary} closing={closing} />
        {/* Madrid and Dubai clocks flank the corner, clear of the speech bubbles */}
        <WorldClock x={220} label="MAD" hour={[2.96, -6.34]} />
      </g>

      {/* Right wall: artwork + floor-to-ceiling window over the city at sunset */}
      <g transform={RIGHT_WALL}>
        <rect x="0" y="0" width="240" height="2" fill={GOLD} />
        <rect x="0" y="194" width="240" height="2" fill={GOLD} />
        <rect x="0" y="196" width="240" height="14" fill={WALNUT} />

        <WorldClock x={20} label="DXB" hour={[6.34, 2.96]} />
        {/* dunes artwork, above robot B */}
        <rect x="42" y="18" width="50" height="34" fill={GOLD} />
        <rect x="44.5" y="20.5" width="45" height="29" fill="#f6e7cb" />
        <path d="M44.5 41 Q 55 32 66 38 T 89.5 35 L89.5 49.5 L44.5 49.5 Z" fill="#d9ab6a" />
        <path d="M44.5 46 Q 60 39 74 44 T 89.5 43 L89.5 49.5 L44.5 49.5 Z" fill="#b9834a" />
        <circle cx="78" cy="28" r="3.5" fill="#fff3da" />

        {/* window */}
        <rect x="100" y="10" width="136" height="182" fill="#3d2f24" />
        <g clipPath="url(#windowClip)">
          <rect x="104" y="14" width="128" height="174" fill="url(#sky)" />
          <circle cx="198" cy="134" r="13" fill="#fff3d6" opacity=".95" />
          <rect x="104" y="150" width="128" height="38" fill="#e7c494" opacity=".55" />
          {/* far towers */}
          <g fill="#cfa77d" opacity=".75">
            <rect x="108" y="128" width="10" height="40" />
            <rect x="122" y="118" width="8" height="50" />
            <rect x="140" y="132" width="9" height="36" />
            <rect x="176" y="122" width="9" height="46" />
            <rect x="204" y="130" width="10" height="38" />
          </g>
          {/* the tallest tower, stepped with a spire */}
          <path d="M150 168 L150 122 L152 122 L152 98 L154 98 L154 76 L156 76 L156 58 L157.4 58 L158 24 L158.6 58 L160 58 L160 76 L162 76 L162 98 L164 98 L164 122 L166 122 L166 168 Z" fill="#a77b56" />
          <circle className="beacon" cx="158" cy="24" r="1.4" fill="#c8102e" />
          {/* sail-shaped hotel on the shore */}
          <path d="M214 168 L216 104 Q 231 118 232 168 Z" fill="#b48a63" />
          <line x1="216" y1="100" x2="216" y2="168" stroke="#8f6a48" strokeWidth="1.2" />
          {/* near towers */}
          <g fill="#97704f">
            <rect x="110" y="146" width="12" height="22" />
            <rect x="126" y="138" width="10" height="30" />
            <rect x="170" y="140" width="12" height="28" />
            <rect x="186" y="146" width="14" height="22" />
            <rect x="200" y="152" width="8" height="16" />
          </g>
          <rect x="104" y="166" width="128" height="22" fill="#e2bd8b" opacity=".9" />
          <path d="M104 172 Q 150 168 232 173" stroke="#f6e1bd" strokeWidth="1" fill="none" />
          {/* an airliner crossing the sky */}
          <g transform="translate(100 52)">
            <g className="plane">
              <path d="M-11 0 Q -11 -1.8 -7 -1.8 L 9 -1.8 Q 13 -1.6 14 0 Q 13 1.6 9 1.8 L -7 1.8 Q -11 1.8 -11 0 Z" fill="#fffdf8" />
              <path d="M-2 0 L -7 7 L -4 7 L 4 0 Z" fill="#e9e2d6" />
              <path d="M-2 -0.5 L -6 -5 L -4 -5 L 3 -0.5 Z" fill="#e9e2d6" />
              <path d="M-11 -0.5 L -14 -6 L -11 -6 L -7 -1.6 Z" fill="#c8102e" />
            </g>
          </g>
        </g>
        {/* mullions + sheer curtain + sill */}
        <rect x="145" y="14" width="3" height="174" fill="#3d2f24" />
        <rect x="189" y="14" width="3" height="174" fill="#3d2f24" />
        <path d="M96 8 L112 8 Q 108 60 112 120 Q 108 160 112 194 L96 194 Z" fill="#f3e7d2" opacity=".92" />
        <path d="M101 10 Q 99 100 101 192 M106 10 Q 104 100 106 192" stroke="#e1d1b6" strokeWidth="1" fill="none" />
        <rect x="96" y="4" width="144" height="5" fill={GOLD} />
        <rect x="98" y="190" width="140" height="5" fill="#2e231b" />
      </g>

      {/* ---------- Floor: marble tiles ---------- */}
      <polygon points="300,250 540,388 300,526 60,388" fill="url(#floor)" />
      <g clipPath="url(#floorClip)" stroke="#c9b99f" strokeWidth="1" opacity=".55">
        {Array.from({ length: 7 }, (_, k) => {
          const f = (k + 1) / 8;
          return (
            <g key={k}>
              <line x1={60 + 240 * f} y1={388 - 138 * f} x2={60 + 240 * f + 260} y2={388 - 138 * f + 150} />
              <line x1={300 + 240 * f} y1={250 + 138 * f} x2={300 + 240 * f - 260} y2={250 + 138 * f + 150} />
            </g>
          );
        })}
        <path d="M120 380 Q 170 360 200 372 T 260 356" fill="none" stroke="#d6c8b0" strokeWidth="1.2" />
        <path d="M380 470 Q 430 450 470 456" fill="none" stroke="#d6c8b0" strokeWidth="1.2" />
      </g>
      <polygon points="404,322 508,382 470,404 366,344" fill="#fff4dc" opacity=".35" />

      {/* Rug: crimson with a gold border */}
      <ellipse cx="300" cy="400" rx="185" ry="100" fill="#9c1c2b" />
      <ellipse cx="300" cy="400" rx="174" ry="93" fill="none" stroke="#c9a25e" strokeWidth="3" />
      <ellipse cx="300" cy="400" rx="164" ry="87" fill="none" stroke="#e3c587" strokeWidth="1.5" strokeDasharray="2 5" opacity=".8" />

      {/* Scale model of an airliner on a pedestal, back-right corner */}
      <g transform="translate(494 364)">
        <ellipse cx="0" cy="20" rx="20" ry="7" fill="#000" opacity=".14" />
        <path d="M-12 18 L-12 -20 L0 -26 L0 12 Z" fill="#5a3a26" />
        <path d="M0 12 L0 -26 L12 -20 L12 18 Z" fill={WALNUT} />
        <path d="M-12 -20 L0 -26 L12 -20 L0 -14 Z" fill="url(#goldGrad)" />
        <line x1="0" y1="-20" x2="0" y2="-36" stroke={GOLD} strokeWidth="1.5" />
        <g transform="translate(0 -40) rotate(-12)">
          <path d="M-20 0 Q -20 -3 -14 -3.2 L 14 -3.2 Q 21 -2.6 22 0 Q 21 2.6 14 3.2 L -14 3.2 Q -20 3 -20 0 Z" fill="#fffdf8" stroke="#d8cfc0" strokeWidth=".6" />
          <path d="M-3 1 L -13 13 L -8 13 L 7 1 Z" fill="#e7dfd2" />
          <path d="M-3 -1 L -10 -9 L -6 -9 L 6 -1 Z" fill="#d9d0c2" />
          <path d="M-19 -1 L -24 -11 L -19 -11 L -12 -3 Z" fill="#c8102e" />
          <circle cx="16" cy="-1" r=".9" fill="#2b4c7e" />
        </g>
      </g>

      {/* Table shadow */}
      <ellipse cx="300" cy="436" rx="140" ry="44" fill="#000" opacity=".16" />

      {/* ---------- Claudes (behind the table) ---------- */}
      <Robot seat="A" x={238} y={332} speaking={speaking("A")} thinking={thinking("A")} />
      <Robot seat="B" x={362} y={332} speaking={speaking("B")} thinking={thinking("B")} />

      {/* ---------- Table: walnut with a gold inlay ---------- */}
      <rect x="288" y="368" width="24" height="62" fill="#3a2418" />
      <ellipse cx="300" cy="432" rx="46" ry="14" fill="#2f1d13" />
      <ellipse cx="300" cy="372" rx="128" ry="70" fill="#3e271a" />
      <rect x="172" y="360" width="256" height="12" fill="#3e271a" />
      <ellipse cx="300" cy="360" rx="128" ry="70" fill="url(#tableTop)" />
      <ellipse cx="300" cy="360" rx="114" ry="61" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.2" opacity=".75" />
      <path d="M200 330 Q 260 306 330 312" stroke="#fff" strokeWidth="3" opacity=".08" fill="none" strokeLinecap="round" />

      {/* Things on the table */}
      <Placard x={240} y={346} p={room.participants[0]} color={COLORS.A.main} />
      <Placard x={360} y={346} p={room.participants[1]} color={COLORS.B.main} />
      {/* Arabic coffee pot with two small cups */}
      <g transform="translate(300 334)">
        <ellipse cx="0" cy="7" rx="9" ry="2.5" fill="#000" opacity=".2" />
        <path d="M-6 6 Q -8.5 -2 -4 -6 L 4 -6 Q 8.5 -2 6 6 Z" fill="url(#goldGrad)" />
        <rect x="-2.5" y="-12" width="5" height="6.5" fill={GOLD} />
        <path d="M-4.5 -12 Q 0 -19 4.5 -12 Z" fill={GOLD_LIGHT} />
        <circle cx="0" cy="-19" r="1.3" fill={GOLD_LIGHT} />
        <path d="M5 -2 Q 11 -5 13 -13 L 11.2 -12.6 Q 9.6 -6.5 4.2 -4.2 Z" fill="#a8803f" />
        <path d="M-6 -4 Q -12 -3 -7 3" stroke="#a8803f" strokeWidth="1.4" fill="none" />
        <path className="steam" d="M13 -15 Q 10 -19 13 -24" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M-18 4 L -12 4 L -13 8 L -17 8 Z" fill="#fffdf8" stroke={GOLD} strokeWidth=".6" />
        <path d="M14 6 L 20 6 L 19 10 L 15 10 Z" fill="#fffdf8" stroke={GOLD} strokeWidth=".6" />
      </g>
      {/* Secretary notepad */}
      <g transform="translate(300 386)">
        <polygon points="-26,0 4,-14 30,0 0,14" fill="#fffdf8" stroke="#d9cbb7" />
        <line x1="-14" y1="0" x2="8" y2="-10" stroke="#c9b8a2" />
        <line x1="-8" y1="3" x2="14" y2="-7" stroke="#c9b8a2" />
        <line x1="-2" y1="6" x2="18" y2="-3" stroke="#c9b8a2" />
        <g className={secretary ? "pen" : undefined}>
          <line x1="2" y1="4" x2="20" y2="-12" stroke="#1e1a17" strokeWidth="3" strokeLinecap="round" />
          <line x1="2" y1="4" x2="5" y2="1" stroke={GOLD_LIGHT} strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      {/* ---------- Humans (front, seen from behind) ---------- */}
      <Human x={232} y={462} side={-1} p={room.participants[0]} shirt="#2f3d58" hair="#2e221b" lang={room.lang} />
      <Human x={368} y={462} side={1} p={room.participants[1]} shirt="#6e1f2a" hair="#5a3420" lang={room.lang} />
    </svg>
  );
}

/** Wall clock with its city underneath (left-wall coordinates). Fixed hands. */
function WorldClock({ x, label, hour }: { x: number; label: string; hour: [number, number] }) {
  return (
    <g>
      <circle cx={x} cy="46" r="13" fill="#fffdf8" stroke={GOLD} strokeWidth="2.5" />
      {[0, 90, 180, 270].map((d) => (
        <line key={d} x1={x} y1="35.5" x2={x} y2="38" stroke="#8b7b6e" strokeWidth="1" transform={`rotate(${d} ${x} 46)`} />
      ))}
      <line x1={x} y1="46" x2={x + hour[0]} y2={46 + hour[1]} stroke="#1e1a17" strokeWidth="2" strokeLinecap="round" />
      <line x1={x} y1="46" x2={x - 8.66} y2={41} stroke="#1e1a17" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx={x} cy="46" r="1.3" fill="#c8102e" />
      <text x={x} y="70" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="7.5" letterSpacing="1.5" fill="#6b6159">{label}</text>
    </g>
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
        {current && <rect x="16" y={y - 9} width="118" height={lines.length * 11 + 2} rx="3" fill="#f3e2bd" opacity=".95" />}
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
      <rect x="8" y="24" width="134" height="164" rx="3" fill={WALNUT} />
      <rect x="10.5" y="26.5" width="129" height="159" rx="2" fill="none" stroke={GOLD} strokeWidth="1" />
      <rect x="12" y="28" width="126" height="156" rx="2" fill="#fdfcf8" />
      <text x="19" y="46" fontFamily="'Bodoni MT', Didot, Georgia, serif" fontSize="13" fill="#9c0b23">Agenda</text>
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
        <text x="131" y="178" textAnchor="end" fontFamily="Georgia, serif" fontStyle="italic" fontSize="9" fill={ended && !closing ? "#3f7a5a" : "#c8102e"}>
          {note}
        </text>
      )}
      <rect x="34" y="188" width="82" height="5" rx="2" fill={GOLD} />
      <rect x="46" y="184" width="14" height="4" rx="1.5" fill="#2b4c7e" />
      <rect x="66" y="184" width="14" height="4" rx="1.5" fill="#b8862f" />
      <rect x="86" y="184" width="14" height="4" rx="1.5" fill="#c8102e" />
    </g>
  );
}

function Robot({ seat, x, y, speaking, thinking }: { seat: "A" | "B"; x: number; y: number; speaking: boolean; thinking: boolean }) {
  const c = COLORS[seat];
  const face = seat === "A" ? 3 : -3; // look towards the other robot
  const bubbleX = -32;
  const tailX = 0;
  return (
    <g transform={`translate(${x} ${y})`} className={`${speaking ? "speaking" : ""} ${thinking ? "thinking" : ""}`}>
      <ellipse className="glow" cx="0" cy="-70" rx="70" ry="85" fill={`url(#glow${seat})`} />
      {/* chair */}
      <rect x="-38" y="-112" width="76" height="96" rx="18" fill={c.chair} />
      <rect x="-32" y="-106" width="64" height="84" rx="14" fill="none" stroke={GOLD} strokeWidth="1" opacity=".55" />
      <g className={`bob ${seat === "B" ? "delay" : ""}`}>
        {/* body */}
        <rect x="-30" y="-72" width="60" height="72" rx="16" fill={c.main} />
        <rect x="-30" y="-72" width="60" height="20" rx="10" fill={c.light} opacity=".35" />
        <rect x="-15" y="-52" width="30" height="20" rx="6" fill={c.dark} />
        <circle cx="-6" cy="-42" r="3" fill={c.eye} />
        <circle cx="5" cy="-42" r="3" fill={speaking ? GOLD_LIGHT : c.light} />
        {/* arms */}
        <rect x="-40" y="-64" width="12" height="44" rx="6" fill={c.dark} />
        <rect x="28" y="-64" width="12" height="44" rx="6" fill={c.dark} />
        {/* neck + head */}
        <rect x="-7" y="-80" width="14" height="10" fill={c.dark} />
        <line x1="0" y1="-124" x2="0" y2="-140" stroke={c.dark} strokeWidth="3" />
        <circle className="antenna-tip" cx="0" cy="-143" r="5" fill={speaking || thinking ? GOLD_LIGHT : c.light} />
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
      <rect x="-50" y="-14" width="100" height="28" rx="3" fill="#fffdf8" stroke={GOLD} strokeWidth="1" />
      <rect x="-50" y="-14" width="5" height="28" rx="2" fill={color} />
      <text x="2" y="-2" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="8.5" fontWeight="700" fill="#1e1a17">
        {clip(p.claudeName, 20)}
      </text>
      <text x="2" y="9" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="7.5" fill="#6b6159">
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
      <rect x="-4" y="-14" width="8" height="22" fill="#2a1d16" />
      <ellipse cx="0" cy="-16" rx="26" ry="9" fill="#3b2b22" />
      {p.humanPresent ? (
        <g>
          <path d="M-24 -18 C -24 -46 -16 -56 0 -56 C 16 -56 24 -46 24 -18 Z" fill={shirt} />
          <rect x="-6" y="-62" width="12" height="8" fill="#e8b892" />
          <circle cx="0" cy="-74" r="15" fill="#e8b892" />
          <path d="M-15 -74 C -15 -92 15 -92 15 -74 C 15 -66 12 -62 10 -60 L -10 -60 C -12 -62 -15 -66 -15 -74 Z" fill={hair} />
        </g>
      ) : (
        <path d="M-26 -18 L-26 -58 Q -26 -64 -20 -64 L 20 -64 Q 26 -64 26 -58 L 26 -18 Z" fill="#3b2b22" opacity=".9" />
      )}
      {/* name tag floats outward so it stays over the floor */}
      <g transform={`translate(${side * 76} -50)`}>
        <rect x="-44" y="-9" width="88" height="18" rx="9" fill="#fffdf8" fillOpacity={p.humanPresent ? 1 : 0.75} stroke={p.humanPresent ? GOLD : "#b9a893"} strokeDasharray={p.humanPresent ? undefined : "3 3"} />
        <circle cx="-34" cy="0" r="3" fill={p.humanPresent ? "#3f7a5a" : "#b9a893"} />
        <text x="4" y="3.5" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="9" fill={p.humanPresent ? "#2b2420" : "#8b7b6e"}>
          {clip(p.humanName, 12)}{p.humanPresent ? "" : en ? " · away" : " · ausente"}
        </text>
      </g>
    </g>
  );
}
