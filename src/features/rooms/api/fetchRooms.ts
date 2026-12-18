import { PAGE_SIZE } from "../constants";
import { mockRoomImage } from "../lib/room-image";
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
  const type = toRoomType(raw.roomType);
  const capacity = typeof raw.capacity === "number" ? raw.capacity : 1;
  return {
    id: String(raw.id),
    name: raw.name ?? "",
    type,
    floor: typeof raw.floor === "number" ? raw.floor : 1,
    capacity,
    pricePer30min: typeof raw.pricePer30min === "number" ? raw.pricePer30min : 0,
    imageUrl: mockRoomImage(type, capacity),
  };
}

/**
 * 목록 요청 주소. page는 0부터.
 * - 날짜 · 시작 · 끝 시간을 고르면: 빈 회의실 검색 GET /api/rooms/available (인원 없으면 1명)
 * - 아니면: 공간 목록 GET /api/rooms (인원 headCount · 이름 검색 q는 있을 때만)
 * TODO(백엔드): 빈 회의실 검색은 이름 검색(q)을 받지 않아, 날짜 · 시간과 함께 쓰면 검색어는 무시된다
 */
function roomListUrl(filters: RoomFilters, page: number, size: number): string {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (filters.date && filters.start && filters.end) {
    params.set("startAt", `${filters.date}T${filters.start}:00`);
    params.set("endAt", `${filters.date}T${filters.end}:00`);
    params.set("headCount", String(filters.people ?? 1));
    return `/api/rooms/available?${params}`;
  }
  if (filters.people) params.set("headCount", String(filters.people));
  if (filters.q) params.set("q", filters.q);
  return `/api/rooms?${params}`;
}

export async function fetchRooms(
  filters: RoomFilters,
  options: { page?: number; pageSize?: number } = {},
): Promise<RoomPageResult> {
  const uiPage = Math.max(1, options.page ?? 1);
  const pageSize = options.pageSize ?? PAGE_SIZE;

  const res = await fetch(roomListUrl(filters, uiPage - 1, pageSize), { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`회의실 목록을 불러오지 못했어요 (${res.status})`);
  }

  const data: BackendRoomPageResponse = await res.json();

  const rawList = Array.isArray(data.content) ? data.content : [];
  const items = rawList.filter((item) => item.active !== false).map(normalizeBackendRoom);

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
