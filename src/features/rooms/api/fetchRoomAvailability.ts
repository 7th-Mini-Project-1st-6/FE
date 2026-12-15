import type { RoomAvailability } from "../types";

export async function fetchRoomAvailability(
  roomId: string,
  date: string,
): Promise<RoomAvailability> {
  const res = await fetch(
    `/api/rooms/${encodeURIComponent(roomId)}/availability?date=${encodeURIComponent(date)}`,
  );
  if (!res.ok) throw new Error(`예약 가능 시간을 불러오지 못했어요 (${res.status})`);
  return res.json();
}
