import { withAuthHeaders } from "@/features/member/api/me";
import type { RoomAvailability } from "../types";

export async function fetchRoomAvailability(
  roomId: string,
  date: string,
  excludeReservationId?: string,
): Promise<RoomAvailability> {
  const params = new URLSearchParams({ date });
  if (excludeReservationId) params.set("excludeReservationId", excludeReservationId);

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/availability?${params}`, {
    cache: "no-store",
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw new Error(`예약 가능 시간을 불러오지 못했어요 (${res.status})`);

  const data = await res.json();
  return {
    date,
    slots: Array.isArray(data?.slots) ? data.slots : [],
    equipments: Array.isArray(data?.equipments) ? data.equipments : [],
  } as RoomAvailability;
}