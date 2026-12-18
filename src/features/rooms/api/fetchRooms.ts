import { PAGE_SIZE } from "../constants";
import { toSearchParams } from "../lib/filters";
import type { RoomFilters, RoomListResponse, RoomSummary, RoomType } from "../types";

export type RoomPageResult = RoomListResponse & {
  page: number;
  totalPages: number;
};

export type BackendRoomItem = {
  id: number | string;
  name: string;
  floor: number;
  roomType: "SEAT" | "ROOM" | "MEETING_ROOM" | string;
  capacity: number;
  pricePer30min: number;
  facilities?: string[];
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  active?: boolean;
};

function toRoomType(roomType: string | undefined): RoomType {
  return roomType === "SEAT" ? "SEAT" : "ROOM";
}

function normalizeBackendRoom(raw: BackendRoomItem): RoomSummary {
  return {
    id: String(raw.id),
    name: raw.name ?? "",
    type: toRoomType(raw.roomType),
    floor: typeof raw.floor === "number" ? raw.floor : 1,
    capacity: typeof raw.capacity === "number" ? raw.capacity : 1,
    pricePer30min: typeof raw.pricePer30min === "number" ? raw.pricePer30min : 0,
    rating: 0,
    reviewCount: 0,
    imageUrl: null,
  };
}

function applyClientFilters(items: RoomSummary[], filters: RoomFilters): RoomSummary[] {
  return items.filter((room) => {
    if (filters.q) {
      const q = filters.q.toLowerCase();
      const matchName = room.name.toLowerCase().includes(q);
      const matchFloor = `${room.floor}층`.includes(q);
      if (!matchName && !matchFloor) return false;
    }
    if (filters.people !== null && room.capacity < filters.people) {
      return false;
    }
    return true;
  });
}

function sortWithSeed(items: RoomSummary[], seed: number): RoomSummary[] {
  const copy = [...items];
  copy.sort((a, b) => {
    const ha = (Number(a.id) * 2654435761 + seed) % 2147483647;
    const hb = (Number(b.id) * 2654435761 + seed) % 2147483647;
    return ha - hb;
  });
  return copy;
}

export async function fetchRooms(
  filters: RoomFilters,
  options: { page?: number; pageSize?: number; seed?: number } = {},
): Promise<RoomPageResult> {
  const pageSize = options.pageSize ?? PAGE_SIZE;
  const seed = options.seed ?? 0;
  const params = toSearchParams(filters);

  const res = await fetch(`/api/rooms?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`회의실 목록을 불러오지 못했어요 (${res.status})`);
  }

  const data = await res.json();

  // 백엔드가 배열([...])로 내려주는 경우와 { items: [...] } 형태로 내려주는 경우 모두 대응
  const rawList: BackendRoomItem[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : [];

  const activeList = rawList.filter((item) => item.active !== false);
  const normalized = activeList.map(normalizeBackendRoom);
  const filtered = applyClientFilters(normalized, filters);
  const ordered = sortWithSeed(filtered, seed);

  const total = ordered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, options.page ?? 1), totalPages);

  const start = (currentPage - 1) * pageSize;
  const items = ordered.slice(start, start + pageSize);
  const nextCursor = currentPage < totalPages ? String(currentPage + 1) : null;

  return {
    items,
    nextCursor,
    total,
    seed,
    page: currentPage,
    totalPages,
  };
}