import "server-only";
import {
  mockRoomDetail,
  mockRoomReviews,
  mockRooms,
  toRoomSummary,
  type MockRoom,
} from "@/mocks/rooms";
import { confirmedFor, confirmedOnDate } from "@/features/reservations/server/reservation-store";
import { listWrittenReviews } from "./written-reviews";
import { hashString } from "@/lib/random";
import {
  CLOSE_HOUR,
  EQUIPMENT,
  OPEN_HOUR,
  PAGE_SIZE,
  SLOT_MINUTES,
  TIME_OPTIONS,
} from "../constants";
import type {
  RoomAvailability,
  RoomDetail,
  RoomFilters,
  RoomListResponse,
  RoomReviewListResponse,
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

/** 목업 예약 현황: 회의실·날짜·슬롯 해시로 약 12%를 다른 사람이 예약한 것으로 본다 (공간이 12개라 낮게) */
function isBookedByOthers(roomId: string, date: string, slot: number) {
  return hashString(`${roomId}|${date}|${slot}`) % 100 < 12;
}

/** 예약 저장소의 확정 예약이 차지한 칸. excludeId 예약은 빼고 따로 돌려준다 */
function reservedSlots(roomId: string, date: string, excludeId?: string) {
  const taken = new Set<number>();
  const mine = new Set<number>();
  for (const r of confirmedFor(roomId, date)) {
    for (let s = toSlot(r.start); s < toSlot(r.end); s++)
      (r.id === excludeId ? mine : taken).add(s);
  }
  return { taken, mine };
}

/**
 * 칸이 찼는지: 목업의 다른 사람 예약 + 실제로 들어온 예약.
 * 예약 변경 중이면(excludeId) 그 예약이 쓰던 칸은 비어 있는 것으로 본다
 */
function bookedChecker(roomId: string, date: string, excludeId?: string) {
  const { taken, mine } = reservedSlots(roomId, date, excludeId);
  return (slot: number) =>
    !mine.has(slot) && (taken.has(slot) || isBookedByOthers(roomId, date, slot));
}

function isAvailable(room: MockRoom, filters: RoomFilters) {
  if (!filters.date) return true;
  const isBooked = bookedChecker(room.id, filters.date);
  if (filters.start && filters.end) {
    for (let s = toSlot(filters.start); s < toSlot(filters.end); s++) {
      if (isBooked(s)) return false;
    }
    return true;
  }
  // 날짜만 고른 경우: 예약 가능한 30분 칸이 하나라도 있으면 가능
  for (let s = 0; s < SLOTS_PER_DAY; s++) {
    if (!isBooked(s)) return true;
  }
  return false;
}

function matchesKeyword(room: MockRoom, q: string) {
  if (!q) return true;
  // 공유오피스 한 곳이라 공간 이름과 층으로 찾는다 (예: "미팅룸", "4층")
  const haystack = `${room.name} ${room.floor}층`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

function matches(room: MockRoom, filters: RoomFilters) {
  if (filters.people && room.capacity < filters.people) return false;
  if (!matchesKeyword(room, filters.q)) return false;
  return isAvailable(room, filters);
}

export async function searchRooms(
  filters: RoomFilters,
  options: { cursor: string | null; size?: number | null },
): Promise<RoomListResponse> {
  const offset = Math.max(0, Number(options.cursor) || 0);
  // 층 → 이름 순 (낮은 층부터)
  const filtered = mockRooms
    .filter((room) => matches(room, filters))
    .sort((a, b) => a.floor - b.floor || Number(a.id) - Number(b.id));
  const size = options.size ?? PAGE_SIZE;
  const items = filtered.slice(offset, offset + size).map(toRoomSummary);
  const next = offset + size;

  return {
    items,
    nextCursor: next < filtered.length ? String(next) : null,
    total: filtered.length,
  };
}

/** 공간 상세. 없는 id면 null */
export async function getRoomDetail(id: string): Promise<RoomDetail | null> {
  const room = mockRooms.find((r) => r.id === id);
  if (!room) return null;
  const detail = mockRoomDetail(room);
  // 회원이 새로 쓴 후기 수도 더한다
  return { ...detail, reviewCount: detail.reviewCount + listWrittenReviews(id).length };
}

const REVIEW_PAGE_SIZE = 5;

/** 공간 후기 (최신 이용일 순). 없는 id면 null */
export async function getRoomReviews(
  id: string,
  cursor: string | null,
  size: number | null = null,
): Promise<RoomReviewListResponse | null> {
  const room = mockRooms.find((r) => r.id === id);
  if (!room) return null;
  // 회원이 새로 쓴 후기를 맨 위에 둔다
  const all = [...listWrittenReviews(room.id), ...mockRoomReviews(room)];
  const offset = Math.max(0, Number(cursor) || 0);
  const next = offset + (size ?? REVIEW_PAGE_SIZE);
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
  excludeReservationId?: string,
): Promise<RoomAvailability | null> {
  const room = mockRooms.find((r) => r.id === id);
  if (!room) return null;
  const slots = TIME_OPTIONS.slice(0, SLOTS_PER_DAY);
  const isBooked = bookedChecker(id, date, excludeReservationId);
  // 오피스 전체에서 이미 빌려 간 장비 수량 (칸별). 공용 장비는 오피스 공용이다
  const rentedOnDate = confirmedOnDate(date).filter((r) => r.id !== excludeReservationId);
  const rented = (equipmentId: string, slot: number) =>
    rentedOnDate
      .filter((r) => toSlot(r.start) <= slot && slot < toSlot(r.end))
      .reduce((sum, r) => sum + (r.equipments.find((e) => e.id === equipmentId)?.quantity ?? 0), 0);
  return {
    date,
    slots: slots.map((start, slot) => ({
      start,
      end: TIME_OPTIONS[slot + 1],
      available: !isBooked(slot),
    })),
    // 목업 재고: 오피스 보유 2~3대, 칸마다 일부는 다른 예약이 빌려 간 것으로 본다
    equipments: EQUIPMENT.filter((e) => room.equipment.includes(e.id)).map((e) => {
      const total = 2 + (hashString(`office|${e.id}`) % 2);
      return {
        id: e.id,
        name: e.label,
        pricePer30min: e.pricePer30min,
        remaining: slots.map((_, slot) => {
          const r = hashString(`office|${e.id}|${date}|${slot}`) % 8;
          const base = r === 0 ? 0 : r === 1 ? total - 1 : total;
          return Math.max(0, base - rented(e.id, slot));
        }),
      };
    }),
  };
}
