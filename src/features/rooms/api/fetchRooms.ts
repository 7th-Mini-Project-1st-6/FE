import { SAMPLE_ROOMS } from "@/mocks/rooms";
import { PAGE_SIZE } from "../constants";
import { toSearchParams } from "../lib/filters";
import type { RoomFilters, RoomListResponse, RoomSummary, RoomType } from "../types";

export type RoomPageResult = RoomListResponse & {
  page: number;
  totalPages: number;
};

type RawBackendRoom = {
  id: number | string;
  name: string;
  type?: RoomType;
  roomType?: "SEAT" | "MEETING_ROOM" | "ROOM";
  floor?: number;
  capacity?: number;
  pricePer30min?: number;
  pricePerHour?: number;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string | null;
};

function normalizeRoom(raw: RawBackendRoom): RoomSummary {
  const resolvedType: RoomType =
    raw.type ?? (raw.roomType === "SEAT" ? "SEAT" : "ROOM");

  const resolvedPricePer30min =
    typeof raw.pricePer30min === "number"
      ? raw.pricePer30min
      : typeof raw.pricePerHour === "number"
        ? Math.round(raw.pricePerHour / 2)
        : 0;

  return {
    id: String(raw.id),
    name: raw.name,
    type: resolvedType,
    floor: raw.floor ?? 1,
    capacity: raw.capacity ?? 1,
    pricePer30min: resolvedPricePer30min,
    rating: raw.rating ?? 0,
    reviewCount: raw.reviewCount ?? 0,
    imageUrl: raw.imageUrl ?? null,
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

  let sourceRooms: RoomSummary[] = [];

  try {
    const res = await fetch(`/api/rooms?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        sourceRooms = data.map(normalizeRoom);
      } else if (Array.isArray(data?.items)) {
        sourceRooms = data.items.map(normalizeRoom);
      }
    }
  } catch {
    sourceRooms = [];
  }

  if (sourceRooms.length === 0) {
    sourceRooms = SAMPLE_ROOMS.map(normalizeRoom);
  }

  const filtered = applyClientFilters(sourceRooms, filters);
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