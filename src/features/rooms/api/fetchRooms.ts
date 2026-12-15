import { toSearchParams } from "../lib/filters";
import type { RoomFilters, RoomListResponse } from "../types";

export async function fetchRooms(
  filters: RoomFilters,
  page: { cursor: string | null; seed: number | null },
): Promise<RoomListResponse> {
  const params = toSearchParams(filters);
  if (page.cursor) params.set("cursor", page.cursor);
  if (page.seed !== null) params.set("seed", String(page.seed));

  const res = await fetch(`/api/rooms?${params}`);
  if (!res.ok) throw new Error(`회의실 목록을 불러오지 못했어요 (${res.status})`);
  return res.json();
}
