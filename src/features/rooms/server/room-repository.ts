import "server-only";
import { mockRooms } from "@/mocks/rooms";
import { hashString, shuffle } from "@/lib/random";
import { CLOSE_HOUR, OPEN_HOUR, PAGE_SIZE, SLOT_MINUTES } from "../constants";
import type { RoomFilters, RoomListResponse, RoomSummary } from "../types";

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
