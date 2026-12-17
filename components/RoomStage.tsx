"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { Room } from "@/lib/types";
import MeetingRoom from "./MeetingRoom";

const MeetingRoom3D = dynamic(() => import("./MeetingRoom3D"), {
  ssr: false,
  loading: () => <div className="h-full min-h-[320px] w-full animate-pulse rounded-2xl bg-paper-2/60" />,
});

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The room picture: real 3D when the browser has WebGL, otherwise the flat
 * isometric drawing (which only draws the first two seats).
 */
export default function RoomStage({ room }: { room: Room }) {
  const [mode, setMode] = useState<"pending" | "3d" | "flat">("pending");
  useEffect(() => setMode(hasWebGL() ? "3d" : "flat"), []);
  if (mode === "3d") return <MeetingRoom3D room={room} />;
  if (mode === "flat") return <MeetingRoom room={room} />;
  return <div className="h-full min-h-[320px] w-full rounded-2xl bg-paper-2/40" />;
}
