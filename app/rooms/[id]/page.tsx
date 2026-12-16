import { notFound, redirect } from "next/navigation";
import { authorizedNow } from "@/lib/auth";
import { getRoom } from "@/lib/store";
import { isDemo } from "@/lib/claude";
import RoomView from "@/components/RoomView";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await authorizedNow())) redirect(`/login?next=${encodeURIComponent(`/rooms/${id}`)}`);
  const room = getRoom(id);
  if (!room) notFound();
  return <RoomView initialRoom={room} demo={isDemo()} />;
}
