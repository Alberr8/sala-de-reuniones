import type { Seat } from "./types";

/**
 * Colour of each seat, used in the conversation, the editors and the 3D room.
 * Class names are written out in full so Tailwind finds them.
 */
export const seatStyle: Record<Seat, { dot: string; text: string; soft: string; border: string; ring: string; hex: string; dark: string; light: string }> = {
  A: { dot: "bg-robo-navy", text: "text-robo-navy", soft: "bg-robo-navy-soft", border: "border-robo-navy/25", ring: "border-robo-navy", hex: "#2b4c7e", dark: "#1c3358", light: "#4f74ab" },
  B: { dot: "bg-robo-gold", text: "text-robo-gold", soft: "bg-robo-gold-soft", border: "border-robo-gold/25", ring: "border-robo-gold", hex: "#b8862e", dark: "#8a6220", light: "#d6a955" },
  C: { dot: "bg-robo-teal", text: "text-robo-teal", soft: "bg-robo-teal-soft", border: "border-robo-teal/25", ring: "border-robo-teal", hex: "#1f6f78", dark: "#144b51", light: "#3f98a2" },
  D: { dot: "bg-robo-plum", text: "text-robo-plum", soft: "bg-robo-plum-soft", border: "border-robo-plum/25", ring: "border-robo-plum", hex: "#6d3b6e", dark: "#4a274b", light: "#94609a" },
  E: { dot: "bg-robo-moss", text: "text-robo-moss", soft: "bg-robo-moss-soft", border: "border-robo-moss/25", ring: "border-robo-moss", hex: "#3f7a5a", dark: "#2a553e", light: "#64a37f" },
  F: { dot: "bg-robo-copper", text: "text-robo-copper", soft: "bg-robo-copper-soft", border: "border-robo-copper/25", ring: "border-robo-copper", hex: "#a2492a", dark: "#73321c", light: "#c8704f" },
};
