import type { RoomDetail } from "../types";

export async function fetchRoomDetail(roomId: string): Promise<RoomDetail> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`);
  if (!res.ok) throw new Error(`공간 정보를 불러오지 못했어요 (${res.status})`);
  return res.json();
}
