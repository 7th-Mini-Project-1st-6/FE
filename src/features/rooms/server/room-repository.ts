import "server-only";
import { mockRoomDetail, mockRoomReviews, mockRooms } from "@/mocks/rooms";
import { hashString, shuffle } from "@/lib/random";
import { CLOSE_HOUR, OPEN_HOUR, PAGE_SIZE, SLOT_MINUTES, TIME_OPTIONS } from "../constants";
import type {
  RoomAvailability,
  RoomDetail,
  RoomFilters,
  RoomListResponse,
  RoomReviewListResponse,
  RoomSummary,
} from "../types";

/**
 * 회의실 조회 (서버 전용).
 * TODO(백엔드): 지금은 목업 데이터를 걸러서 돌려준다. 실제 API가 생기면 이 함수 안만 바꾸면 된다.
 */

const SLOTS_PER_DAY = ((CLOSE_HOUR - OPEN_HOUR) * 60) / SLOT_MINUTES;

function toSlot(time: string) {
  const [h, m] = time.split(":").map(Number);
  return (h * 60 + m - OPEN_HOUR * 60) / SLOT_MINUTES;
}

/** 목업 예약 현황: 회의실·날짜·슬롯 해시로 약 30%를 예약된 것으로 본다 */
function isBooked(roomId: string, date: string, slot: number) {
  return hashString(`${roomId}|${date}|${slot}`) % 10 < 3;
}

function isAvailable(room: RoomSummary, filters: RoomFilters) {
  if (!filters.date) return true;
  if (filters.start && filters.end) {
    for (let s = toSlot(filters.start); s < toSlot(filters.end); s++) {
      if (isBooked(room.id, filters.date, s)) return false;
    }
    return true;
  }
  // 날짜만 고른 경우: 1시간(연속 2슬롯) 이상 비어 있으면 가능
  for (let s = 0; s < SLOTS_PER_DAY - 1; s++) {
    if (!isBooked(room.id, filters.date, s) && !isBooked(room.id, filters.date, s + 1)) return true;
  }
  return false;
}

function matchesKeyword(room: RoomSummary, q: string) {
  if (!q) return true;
  const haystack =
    `${room.name} ${room.branchName} ${room.areaLabel} ${room.address}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

function matches(room: RoomSummary, filters: RoomFilters) {
  if (filters.regions.length) {
    const ok = filters.regions.some((id) => id === room.regionId || id === room.areaId);
    if (!ok) return false;
  }
  if (filters.people && room.capacity < filters.people) return false;
  if (!filters.equipment.every((e) => room.equipment.includes(e))) return false;
  if (!matchesKeyword(room, filters.q)) return false;
  return isAvailable(room, filters);
}

export async function searchRooms(
  filters: RoomFilters,
  options: { cursor: string | null; seed: number | null },
): Promise<RoomListResponse> {
  const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
  const offset = Math.max(0, Number(options.cursor) || 0);

  const filtered = shuffle(
    mockRooms.filter((room) => matches(room, filters)),
    seed,
  );
  const items = filtered.slice(offset, offset + PAGE_SIZE);
  const next = offset + PAGE_SIZE;

  return {
    items,
    nextCursor: next < filtered.length ? String(next) : null,
    total: filtered.length,
    seed,
  };
}

/** 공간 상세. 없는 id면 null */
export async function getRoomDetail(id: string): Promise<RoomDetail | null> {
  const room = mockRooms.find((r) => r.id === id);
  return room ? mockRoomDetail(room) : null;
}

const REVIEW_PAGE_SIZE = 5;

/** 공간 후기 (최신 이용일 순). 없는 id면 null */
export async function getRoomReviews(
  id: string,
  cursor: string | null,
): Promise<RoomReviewListResponse | null> {
  const room = mockRooms.find((r) => r.id === id);
  if (!room) return null;
  const all = mockRoomReviews(room);
  const offset = Math.max(0, Number(cursor) || 0);
  const next = offset + REVIEW_PAGE_SIZE;
  const average = all.length ? all.reduce((sum, r) => sum + r.rating, 0) / all.length : 0;
  return {
    items: all.slice(offset, next),
    nextCursor: next < all.length ? String(next) : null,
    total: all.length,
    averageRating: Math.round(average * 10) / 10,
  };
}

/**
 * 하루 예약 가능 시간표 (30분 칸). 없는 id면 null
 * 지난 시각 막기는 사용자 시간대 기준이라 화면에서 처리한다.
 */
export async function getRoomAvailability(
  id: string,
  date: string,
): Promise<RoomAvailability | null> {
  if (!mockRooms.some((r) => r.id === id)) return null;
  return {
    date,
    slots: TIME_OPTIONS.slice(0, SLOTS_PER_DAY).map((start, slot) => ({
      start,
      available: !isBooked(id, date, slot),
    })),
  };
}
