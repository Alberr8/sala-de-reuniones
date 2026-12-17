"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Participant, Room } from "@/lib/types";
import { seatStyle } from "@/lib/seats";

/*
 * The meeting room in real 3D (three.js through React Three Fiber): a round
 * walnut table with one robot Claude per seat (2–6), the agenda on a
 * whiteboard, a sunset skyline in the window. Drag to turn, scroll to zoom.
 * Nothing is loaded from outside: every texture is drawn on a canvas here.
 */

const WALNUT = "#5a3b26";
const WALNUT_DARK = "#3e2817";
const GOLD = "#b08d57";
const IVORY = "#f3ece0";
const CRIMSON = "#9c0b23";
const ROOM = 5; // half the floor side, in metres

type Mood = "idle" | "thinking" | "speaking";

/* ---------- canvas textures ---------- */

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(...repeat);
  }
  return tex;
}

function wrapLines(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out.slice(0, 2);
}

function agendaTexture(room: Room) {
  const en = room.lang === "en";
  return canvasTexture(1024, 620, (g) => {
    g.fillStyle = "#fdfbf7";
    g.fillRect(0, 0, 1024, 620);
    g.fillStyle = "#c8102e";
    g.font = "italic 600 64px 'Bodoni MT', Didot, Georgia, serif";
    g.fillText("Agenda", 56, 96);
    g.fillStyle = "#8a7d70";
    g.font = "32px system-ui, sans-serif";
    const total = room.agenda.length;
    g.fillText(`${Math.min(room.currentIndex + 1, total)}/${total}`, 900, 90);
    g.strokeStyle = "#d9ccb6";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(56, 124);
    g.lineTo(968, 124);
    g.stroke();
    let y = 190;
    const visible = room.agenda.slice(0, 5);
    visible.forEach((item, i) => {
      const done = room.minutes.some((m) => m.agendaIndex === i);
      const current = i === room.currentIndex && room.status !== "ended";
      g.font = `${current ? "700" : "400"} 40px system-ui, sans-serif`;
      const lines = wrapLines(g, item, 780);
      const h = lines.length * 48;
      if (current) {
        g.fillStyle = "#f3e2bd";
        g.fillRect(40, y - 44, 944, h + 22);
      }
      g.fillStyle = done ? "#9a8f84" : "#1e1a17";
      g.fillText(done ? "✓" : `${i + 1}.`, 64, y);
      lines.forEach((l, j) => {
        g.fillText(l, 130, y + j * 48);
        if (done) {
          const w = g.measureText(l).width;
          g.fillRect(130, y + j * 48 - 14, w, 3);
        }
      });
      y += h + 30;
    });
    if (room.agenda.length > visible.length) {
      g.fillStyle = "#8a7d70";
      g.font = "32px system-ui, sans-serif";
      g.fillText(en ? `+${room.agenda.length - visible.length} more` : `+${room.agenda.length - visible.length} más`, 130, y);
    }
  });
}

function skylineTexture() {
  return canvasTexture(1024, 560, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, "#f2b27a");
    sky.addColorStop(0.55, "#f8d7a6");
    sky.addColorStop(1, "#fbe9c9");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 560);
    // Sun low over the water.
    g.fillStyle = "rgba(255,240,205,0.95)";
    g.beginPath();
    g.arc(760, 420, 70, 0, Math.PI * 2);
    g.fill();
    // Far towers.
    g.fillStyle = "#d9a57a";
    const far = [[40, 330, 60], [120, 300, 50], [190, 350, 70], [610, 320, 50], [680, 290, 60], [900, 340, 70]];
    for (const [x, top, w] of far) g.fillRect(x, top, w, 560 - top);
    // Mid towers.
    g.fillStyle = "#b9805a";
    const mid = [[0, 400, 90], [260, 380, 60], [330, 410, 80], [560, 390, 60], [820, 400, 80], [940, 380, 84]];
    for (const [x, top, w] of mid) g.fillRect(x, top, w, 560 - top);
    // The tall stepped tower.
    g.fillStyle = "#9c6a48";
    const cx = 450;
    const steps = [[70, 470], [56, 380], [44, 290], [32, 200], [20, 130], [10, 80]];
    for (const [hw, top] of steps) g.fillRect(cx - hw, top, hw * 2, 560 - top);
    g.fillRect(cx - 3, 20, 6, 70);
    g.fillStyle = "#ff3b3b";
    g.beginPath();
    g.arc(cx, 20, 6, 0, Math.PI * 2);
    g.fill();
    // Sail-shaped hotel on the right.
    g.fillStyle = "#a87352";
    g.beginPath();
    g.moveTo(1000, 560);
    g.lineTo(1000, 250);
    g.quadraticCurveTo(900, 380, 880, 560);
    g.fill();
    // Water.
    g.fillStyle = "rgba(220,170,130,0.55)";
    g.fillRect(0, 520, 1024, 40);
  });
}

function latticeTexture() {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = IVORY;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = GOLD;
    g.lineWidth = 4;
    g.save();
    g.translate(64, 64);
    g.strokeRect(-26, -26, 52, 52);
    g.rotate(Math.PI / 4);
    g.strokeRect(-26, -26, 52, 52);
    g.restore();
    g.beginPath();
    g.arc(64, 64, 7, 0, Math.PI * 2);
    g.stroke();
  }, [24, 1]);
}

function marbleTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = "#efe6d8";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(160,140,115,0.35)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254);
    g.strokeStyle = "rgba(190,175,150,0.25)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(20, 240);
    g.bezierCurveTo(90, 160, 150, 200, 240, 40);
    g.stroke();
  }, [6, 6]);
}

function clockTexture(hour: number, label: string) {
  return canvasTexture(256, 300, (g) => {
    g.clearRect(0, 0, 256, 300);
    g.fillStyle = "#fffdf8";
    g.strokeStyle = GOLD;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(128, 128, 110, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = "#1e1a17";
    g.lineCap = "round";
    const hand = (angle: number, len: number, w: number) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(128, 128);
      g.lineTo(128 + Math.sin(angle) * len, 128 - Math.cos(angle) * len);
      g.stroke();
    };
    hand(((hour % 12) / 12) * Math.PI * 2 + Math.PI / 12, 55, 10);
    hand(Math.PI * 0.2, 85, 6);
    g.fillStyle = "#c8102e";
    g.beginPath();
    g.arc(128, 128, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#5d5249";
    g.font = "600 40px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(label, 128, 290);
  });
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** Table placard: Claude's name, then the human and whether they are in the room. */
function plateTexture(p: Participant, color: string, en: boolean) {
  return canvasTexture(640, 210, (g) => {
    g.fillStyle = "rgba(60,40,25,0.25)";
    roundRect(g, 10, 16, 620, 186, 22);
    g.fill();
    g.fillStyle = "#fffdf8";
    roundRect(g, 4, 6, 620, 186, 22);
    g.fill();
    g.strokeStyle = GOLD;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = color;
    roundRect(g, 4, 6, 26, 186, 22);
    g.fill();
    g.textAlign = "center";
    g.fillStyle = "#1e1a17";
    let size = 62;
    do {
      g.font = `600 ${size}px system-ui, sans-serif`;
      size -= 4;
    } while (g.measureText(p.claudeName).width > 540 && size > 28);
    g.fillText(p.claudeName, 325, 92);
    g.font = "500 46px system-ui, sans-serif";
    g.fillStyle = "#3d342d";
    const who = `${p.humanName}${p.humanPresent ? "" : en ? " · away" : " · ausente"}`;
    const w = g.measureText(who).width;
    g.fillText(who, 335, 158);
    g.fillStyle = p.humanPresent ? "#3f7a5a" : "#cbbfae";
    g.beginPath();
    g.arc(335 - w / 2 - 22, 144, 11, 0, Math.PI * 2);
    g.fill();
  });
}

function bubbleTexture(color: string, mood: Mood) {
  return canvasTexture(256, 180, (g) => {
    g.fillStyle = "#ffffff";
    g.strokeStyle = color;
    g.lineWidth = 10;
    roundRect(g, 10, 10, 236, 120, 50);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(110, 128);
    g.lineTo(128, 168);
    g.lineTo(146, 128);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(104, 118, 48, 12);
    g.fillStyle = color;
    for (let i = 0; i < (mood === "speaking" ? 5 : 3); i++) {
      if (mood === "speaking") roundRect(g, 64 + i * 28, 44, 14, 52, 7);
      else { g.beginPath(); g.arc(88 + i * 40, 70, 13, 0, Math.PI * 2); }
      g.fill();
    }
  });
}

function Bubble({ color, mood, reduced }: { color: string; mood: Mood; reduced: boolean }) {
  const speaking = useMemo(() => bubbleTexture(color, "speaking"), [color]);
  const thinking = useMemo(() => bubbleTexture(color, "thinking"), [color]);
  const ref = useRef<THREE.Sprite>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reduced) return;
    const k = 1 + Math.sin(clock.elapsedTime * (mood === "speaking" ? 10 : 4)) * 0.04;
    ref.current.scale.set(0.5 * k, 0.35 * k, 1);
  });
  return (
    <sprite ref={ref} position={[0, 2.08, 0]} scale={[0.5, 0.35, 1]} visible={mood !== "idle"}>
      <spriteMaterial map={mood === "thinking" ? thinking : speaking} transparent depthTest={false} />
    </sprite>
  );
}

function SecretaryNote({ text }: { text: string }) {
  const tex = useMemo(
    () =>
      canvasTexture(900, 120, (g) => {
        g.fillStyle = "rgba(255,255,255,0.95)";
        roundRect(g, 4, 4, 892, 112, 56);
        g.fill();
        g.strokeStyle = "#e5dac8";
        g.lineWidth = 4;
        g.stroke();
        g.fillStyle = "#6b6159";
        g.font = "italic 50px Georgia, serif";
        g.textAlign = "center";
        g.fillText(`✍ ${text}`, 450, 78);
      }),
    [text],
  );
  return (
    <sprite position={[0, 1.45, 0]} scale={[1.9, 0.25, 1]}>
      <spriteMaterial map={tex} transparent depthTest={false} />
    </sprite>
  );
}

/* ---------- room pieces ---------- */

function Walls({ room }: { room: Room }) {
  const lattice = useMemo(latticeTexture, []);
  const skyline = useMemo(skylineTexture, []);
  const agenda = useMemo(() => agendaTexture(room), [room]);
  const madrid = useMemo(() => clockTexture(new Date().getHours(), "MAD"), []);
  const dubai = useMemo(() => clockTexture(new Date().getHours() + 3, "DXB"), []);
  const H = 3.2;
  return (
    <group>
      {/* Left wall (x = -ROOM) with the whiteboard. */}
      <mesh position={[-ROOM, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM * 2, H]} />
        <meshStandardMaterial color={IVORY} />
      </mesh>
      <mesh position={[-ROOM + 0.01, H - 0.22, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[ROOM * 2, 0.36]} />
        <meshStandardMaterial map={lattice} />
      </mesh>
      <mesh position={[-ROOM + 0.06, 0.09, 0]}>
        <boxGeometry args={[0.1, 0.18, ROOM * 2]} />
        <meshStandardMaterial color={WALNUT_DARK} />
      </mesh>
      <group position={[-ROOM + 0.06, 1.62, -2.3]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.3, 2.0, 0.08]} />
          <meshStandardMaterial color={WALNUT} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[3.1, 1.86]} />
          <meshStandardMaterial map={agenda} roughness={0.35} />
        </mesh>
        <mesh position={[0, -1.05, 0.08]}>
          <boxGeometry args={[2.4, 0.05, 0.14]} />
          <meshStandardMaterial color={WALNUT_DARK} />
        </mesh>
      </group>
      {/* Back wall (z = -ROOM) with the window and clocks. */}
      <mesh position={[0, H / 2, -ROOM]} receiveShadow>
        <planeGeometry args={[ROOM * 2, H]} />
        <meshStandardMaterial color="#efe6d6" />
      </mesh>
      <mesh position={[0, H - 0.22, -ROOM + 0.01]}>
        <planeGeometry args={[ROOM * 2, 0.36]} />
        <meshStandardMaterial map={lattice} />
      </mesh>
      <mesh position={[0, 0.09, -ROOM + 0.06]}>
        <boxGeometry args={[ROOM * 2, 0.18, 0.1]} />
        <meshStandardMaterial color={WALNUT_DARK} />
      </mesh>
      <mesh position={[0.9, 1.55, -ROOM + 0.02]}>
        <planeGeometry args={[5.4, 2.3]} />
        <meshBasicMaterial map={skyline} toneMapped={false} />
      </mesh>
      {[-1.8, -0.45, 0.9, 2.25, 3.6].map((x) => (
        <mesh key={x} position={[x, 1.55, -ROOM + 0.06]} castShadow>
          <boxGeometry args={[0.07, 2.34, 0.08]} />
          <meshStandardMaterial color="#2b211b" />
        </mesh>
      ))}
      {[0.38, 2.72].map((y) => (
        <mesh key={y} position={[0.9, y, -ROOM + 0.06]}>
          <boxGeometry args={[5.5, 0.07, 0.1]} />
          <meshStandardMaterial color="#2b211b" />
        </mesh>
      ))}
      {[[-3.9, madrid], [-2.95, dubai]].map(([x, tex]) => (
        <mesh key={x as number} position={[x as number, 2.05, -ROOM + 0.02]}>
          <planeGeometry args={[0.6, 0.7]} />
          <meshBasicMaterial map={tex as THREE.Texture} transparent />
        </mesh>
      ))}
    </group>
  );
}

function Floor() {
  const marble = useMemo(marbleTexture, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM * 2, ROOM * 2]} />
        <meshStandardMaterial map={marble} roughness={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <circleGeometry args={[3.0, 64]} />
        <meshStandardMaterial color="#7f1324" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.7, 2.78, 64]} />
        <meshStandardMaterial color={GOLD} />
      </mesh>
    </group>
  );
}

function CoffeePot() {
  const points = useMemo(
    () => [[0, 0], [0.09, 0], [0.1, 0.04], [0.07, 0.12], [0.05, 0.16], [0.08, 0.2], [0.05, 0.24], [0.012, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)),
    [],
  );
  return (
    <group position={[0.15, 0.78, -0.1]}>
      <mesh castShadow>
        <latheGeometry args={[points, 32]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0.12, 0.14, 0]} rotation={[0, 0, -0.7]}>
        <cylinderGeometry args={[0.012, 0.02, 0.16, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
      </mesh>
      {[[-0.35, 0.15], [-0.3, -0.25]].map(([x, z]) => (
        <mesh key={x} position={[x, 0.03, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.035, 0.06, 16]} />
          <meshStandardMaterial color="#fbf5ea" />
        </mesh>
      ))}
    </group>
  );
}

function Table({ secretary }: { secretary: string | null }) {
  return (
    <group>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.55, 0.08, 64]} />
        <meshStandardMaterial color={WALNUT} roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.781, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.25, 1.29, 64]} />
        <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.37, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.4, 0.7, 24]} />
        <meshStandardMaterial color={WALNUT_DARK} />
      </mesh>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.7, 0.75, 0.06, 32]} />
        <meshStandardMaterial color={WALNUT_DARK} />
      </mesh>
      {/* The minutes on the table. */}
      <mesh position={[-0.2, 0.782, 0.45]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <planeGeometry args={[0.42, 0.3]} />
        <meshStandardMaterial color="#fffdf8" />
      </mesh>
      <CoffeePot />
      {secretary && <SecretaryNote text={secretary} />}
    </group>
  );
}

function Airliner() {
  return (
    <group position={[3.7, 0, -3.7]} rotation={[0, -0.8, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.35, 0.9, 0.35]} />
        <meshStandardMaterial color={WALNUT} />
      </mesh>
      <group position={[0, 1.02, 0]} rotation={[0, 0, 0.12]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.06, 0.7, 6, 16]} />
          <meshStandardMaterial color="#fbfbf9" roughness={0.3} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.015, 0.9]} />
          <meshStandardMaterial color="#e9e6e0" />
        </mesh>
        <mesh position={[-0.36, 0.12, 0]}>
          <boxGeometry args={[0.12, 0.2, 0.015]} />
          <meshStandardMaterial color={CRIMSON} />
        </mesh>
        <mesh position={[-0.36, 0.02, 0]}>
          <boxGeometry args={[0.08, 0.012, 0.3]} />
          <meshStandardMaterial color="#e9e6e0" />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- people ---------- */

function Chair({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[0.62, 0.1, 0.58]} radius={0.04} position={[0, 0.5, 0]} castShadow>
        <meshStandardMaterial color="#3a2a22" roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.8, 0.1]} radius={0.05} position={[0, 0.92, -0.26]} castShadow>
        <meshStandardMaterial color="#3a2a22" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 1.33, -0.26]}>
        <boxGeometry args={[0.5, 0.03, 0.11]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.45, 12]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.04, 20]} />
        <meshStandardMaterial color={WALNUT_DARK} />
      </mesh>
    </group>
  );
}

function Robot({ p, mood, reduced }: { p: Participant; mood: Mood; reduced: boolean }) {
  const st = seatStyle[p.seat];
  const body = useRef<THREE.Group>(null);
  const tip = useRef<THREE.MeshStandardMaterial>(null);
  const eyes = useRef<THREE.Group>(null);
  const phase = useMemo(() => Math.random() * 10, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    if (body.current && !reduced) {
      const amp = mood === "speaking" ? 0.025 : 0.008;
      const speed = mood === "speaking" ? 9 : 1.8;
      body.current.position.y = Math.sin(t * speed) * amp;
      body.current.rotation.z = mood === "speaking" ? Math.sin(t * 4.5) * 0.03 : 0;
    }
    if (tip.current) tip.current.emissiveIntensity = mood === "idle" ? 0.15 : 0.6 + Math.sin(t * 6) * 0.4;
    if (eyes.current && !reduced) eyes.current.scale.y = (t % 5) < 0.12 ? 0.15 : 1;
  });

  return (
    <group ref={body}>
      {/* Body */}
      <RoundedBox args={[0.5, 0.52, 0.36]} radius={0.1} position={[0, 0.82, -0.02]} castShadow>
        <meshStandardMaterial color={st.hex} roughness={0.35} metalness={0.15} />
      </RoundedBox>
      <RoundedBox args={[0.24, 0.12, 0.02]} radius={0.02} position={[0, 0.8, 0.165]}>
        <meshStandardMaterial color={st.dark} />
      </RoundedBox>
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 0.8, 0.18]}>
          <sphereGeometry args={[0.025, 12, 12]} />
          <meshStandardMaterial color={x < 0 ? "#dfe8f5" : GOLD} emissive={x < 0 ? "#dfe8f5" : GOLD} emissiveIntensity={0.4} />
        </mesh>
      ))}
      {/* Arms resting on the table */}
      {[-0.31, 0.31].map((x) => (
        <RoundedBox key={x} args={[0.11, 0.11, 0.42]} radius={0.05} position={[x, 0.78, 0.12]} castShadow>
          <meshStandardMaterial color={st.dark} roughness={0.4} />
        </RoundedBox>
      ))}
      {/* Neck and head */}
      <mesh position={[0, 1.12, -0.02]}>
        <cylinderGeometry args={[0.07, 0.07, 0.08, 12]} />
        <meshStandardMaterial color={st.dark} />
      </mesh>
      <RoundedBox args={[0.52, 0.4, 0.42]} radius={0.12} position={[0, 1.34, -0.02]} castShadow>
        <meshStandardMaterial color={st.light} roughness={0.3} metalness={0.1} />
      </RoundedBox>
      <RoundedBox args={[0.4, 0.24, 0.02]} radius={0.06} position={[0, 1.33, 0.19]}>
        <meshStandardMaterial color="#1d2530" roughness={0.2} />
      </RoundedBox>
      <group ref={eyes} position={[0, 1.35, 0.205]}>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <sphereGeometry args={[0.032, 16, 16]} />
            <meshStandardMaterial color="#e8f0ff" emissive="#cfe0ff" emissiveIntensity={0.9} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1.27, 0.205]}>
        <boxGeometry args={[mood === "speaking" ? 0.1 : 0.07, mood === "speaking" ? 0.03 : 0.012, 0.01]} />
        <meshStandardMaterial color="#e8f0ff" emissive="#cfe0ff" emissiveIntensity={0.7} />
      </mesh>
      {/* Antenna */}
      <mesh position={[0, 1.62, -0.02]}>
        <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        <meshStandardMaterial color={st.dark} />
      </mesh>
      <mesh position={[0, 1.72, -0.02]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial ref={tip} color={GOLD} emissive="#ffd27a" emissiveIntensity={0.15} metalness={0.5} />
      </mesh>
    </group>
  );
}

function SeatGroup({ p, angle, mood, reduced, lang }: { p: Participant; angle: number; mood: Mood; reduced: boolean; lang: Room["lang"] }) {
  const r = 2.15;
  const x = Math.cos(angle) * r;
  const z = Math.sin(angle) * r;
  const face = Math.atan2(-x, -z);
  const st = seatStyle[p.seat];
  const en = lang === "en";
  const plate = useMemo(() => plateTexture(p, st.hex, en), [p, st.hex, en]);
  return (
    <group position={[x, 0, z]} rotation={[0, face, 0]}>
      <Chair color={st.hex} />
      <Robot p={p} mood={mood} reduced={reduced} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} visible={mood !== "idle"}>
        <ringGeometry args={[0.38, 0.5, 40]} />
        <meshBasicMaterial color={st.light} transparent opacity={0.75} />
      </mesh>
      <Bubble color={st.hex} mood={mood} reduced={reduced} />
      {/* Name plate standing on the table, in front of the seat. */}
      <sprite position={[0, 1.0, 0.85]} scale={[1.02, 0.335, 1]}>
        <spriteMaterial map={plate} transparent />
      </sprite>
    </group>
  );
}

const TARGET = new THREE.Vector3(-0.9, 1.2, -0.9);
const VIEW_DIR = new THREE.Vector3(4.9, 2.95, 4.9).normalize();

/** Backs the camera off in narrow panels so every seat stays in frame. */
function CameraFit({ seats }: { seats: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const wide = seats > 3 ? 1.45 : 1.25;
    const dist = 7.1 * Math.min(Math.max(wide / aspect, 1), 1.8);
    camera.position.copy(TARGET).addScaledVector(VIEW_DIR, dist);
    camera.lookAt(TARGET);
  }, [camera, size.width, size.height, seats]);
  return null;
}

/** Seats spread on the far side of the table, so every robot faces the camera. */
function seatAngles(n: number): number[] {
  const centre = (-135 * Math.PI) / 180; // away from the camera, which sits at +x +z
  const span = Math.min(((n - 1) * 52 * Math.PI) / 180, (250 * Math.PI) / 180);
  if (n === 1) return [centre];
  return Array.from({ length: n }, (_, i) => centre - span / 2 + (span * i) / (n - 1));
}

function Scene({ room, reduced }: { room: Room; reduced: boolean }) {
  const a = room.activity;
  const angles = seatAngles(room.participants.length);
  const en = room.lang === "en";
  const secretary = a.kind === "secretary" ? (en ? "Secretary writing the minutes" : "El secretario redacta el acta") : a.kind === "closing" ? (en ? "Writing the final minutes" : "Redactando el acta final") : null;
  return (
    <>
      <color attach="background" args={["#f6f0e6"]} />
      <hemisphereLight args={["#fff4e2", "#7a5a40", 0.75]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[2.5, 6, -6]}
        intensity={2.1}
        color="#ffd9a8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0004}
      />
      <pointLight position={[0, 3, 0]} intensity={6} distance={7} color="#ffe7c2" />
      <Walls room={room} />
      <Floor />
      <Table secretary={secretary} />
      <Airliner />
      {room.participants.map((p, i) => {
        const mood: Mood = (a.kind === "speaking" || a.kind === "thinking") && a.seat === p.seat ? a.kind : "idle";
        return <SeatGroup key={p.seat} p={p} angle={angles[i]} mood={mood} reduced={reduced} lang={room.lang} />;
      })}
      <CameraFit seats={room.participants.length} />
      <OrbitControls
        target={[-0.9, 1.2, -0.9]}
        enablePan={false}
        minDistance={3.5}
        maxDistance={15}
        minPolarAngle={0.45}
        maxPolarAngle={1.35}
        minAzimuthAngle={-0.15}
        maxAzimuthAngle={Math.PI / 2 + 0.15}
        enableDamping
      />
    </>
  );
}

export default function MeetingRoom3D({ room }: { room: Room }) {
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  return (
    <div className="relative h-full min-h-[320px] w-full overflow-hidden rounded-2xl">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [4.4, 3.9, 4.4], fov: 42 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        aria-label={room.lang === "en" ? "3D meeting room" : "Sala de reuniones en 3D"}
      >
        <Scene room={room} reduced={reduced} />
      </Canvas>
      <p className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-ink-soft/80">
        {room.lang === "en" ? "Drag to turn · scroll to zoom" : "Arrastra para girar · rueda para acercar"}
      </p>
    </div>
  );
}
