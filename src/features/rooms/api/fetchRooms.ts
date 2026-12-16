import { toSearchParams } from "../lib/filters";
import type { RoomFilters, RoomListResponse } from "../types";

type RawBackendRoom = {
  id: number | string;
  name: string;
  branchName?: string;
  regionId?: string;
  areaId?: string;
  areaLabel?: string;
  address?: string;
  floor?: number;
  roomType?: "SEAT" | "MEETING_ROOM";
  capacity?: number;
  pricePer30min?: number;
  pricePerHour?: number;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string | null;
  facilities?: string[];
  description?: string;
  active?: boolean;
};

function normalizeRoom(raw: RawBackendRoom): RoomListResponse["items"][number] {
  const hourlyFrom30Min =
    typeof raw.pricePer30min === "number" ? raw.pricePer30min * 2 : 0;

  return {
    id: String(raw.id),
    name: raw.name,
    branchName: raw.branchName ?? (raw.roomType === "SEAT" ? "공용 좌석" : "회의실"),
    regionId: raw.regionId ?? "seoul",
    areaId: raw.areaId ?? "seoul-gangnam",
    areaLabel: raw.areaLabel ?? `${raw.floor ?? 1}층`,
    address: raw.address ?? raw.description ?? "",
    floor: raw.floor ?? 1,
    capacity: raw.capacity ?? 1,
    pricePerHour: raw.pricePerHour ?? hourlyFrom30Min,
    rating: raw.rating ?? 0,
    reviewCount: raw.reviewCount ?? 0,
    imageUrl: raw.imageUrl ?? null,
  } as RoomListResponse["items"][number];
}

export async function fetchRooms(
  filters: RoomFilters,
  page: { cursor: string | null; seed: number | null },
): Promise<RoomListResponse> {
  const params = toSearchParams(filters);
  if (page.cursor) params.set("cursor", page.cursor);
  if (page.seed !== null) params.set("seed", String(page.seed));

  const res = await fetch(`/api/rooms?${params}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`회의실 목록을 불러오지 못했어요 (${res.status})`);

  const data = await res.json();
  if (Array.isArray(data)) {
    const items = data.map(normalizeRoom);
    return {
      items,
      nextCursor: null,
      total: items.length,
    } as RoomListResponse;
  }

  return {
    ...data,
    items: Array.isArray(data.items) ? data.items.map(normalizeRoom) : [],
  };
}