import { PAGE_SIZE } from "../constants";
import { toSearchParams } from "../lib/filters";
import type { RoomFilters, RoomListResponse, RoomSummary, RoomType } from "../types";

export type RoomPageResult = RoomListResponse & {
  page: number;
  totalPages: number;
  first: boolean;
  last: boolean;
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

export type BackendRoomPageResponse = {
  content: BackendRoomItem[];
  first: boolean;
  last: boolean;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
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

export async function fetchRooms(
  filters: RoomFilters,
  options: { page?: number; pageSize?: number } = {},
): Promise<RoomPageResult> {
  const uiPage = Math.max(1, options.page ?? 1);
  const pageSize = options.pageSize ?? PAGE_SIZE;

  const params = toSearchParams(filters);
  // offset 0처리 ㅡ uiPage - 1 전달
  params.set("page", String(uiPage - 1));
  params.set("size", String(pageSize));

  const res = await fetch(`/api/rooms?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`회의실 목록을 불러오지 못했어요 (${res.status})`);
  }

  const data: BackendRoomPageResponse = await res.json();

  const rawList = Array.isArray(data.content) ? data.content : [];
  const items = rawList
    .filter((item) => item.active !== false)
    .map(normalizeBackendRoom);

  const currentPage = typeof data.page === "number" ? data.page + 1 : uiPage;
  const totalPages = Math.max(1, data.totalPages ?? 1);
  const total = data.totalElements ?? items.length;
  const isLast = Boolean(data.last ?? currentPage >= totalPages);

  return {
    items,
    nextCursor: isLast ? null : String(currentPage + 1),
    total,
    page: currentPage,
    totalPages,
    first: Boolean(data.first ?? currentPage <= 1),
    last: isLast,
  };
}