import { notFound } from "next/navigation";
import { getRoom } from "@/lib/store";
import { isDemo } from "@/lib/claude";
import RoomView from "@/components/RoomView";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const room = getRoom((await params).id);
  if (!room) notFound();
  return <RoomView initialRoom={room} demo={isDemo()} />;
}
