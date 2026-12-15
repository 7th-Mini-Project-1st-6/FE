import { addDays, isValidDateString, parseDate, toDateString } from "@/lib/date";
import { BOOKING_WINDOW_DAYS, MAX_BOOKING_HOURS } from "@/lib/policy";
import {
  findRegionLabel,
  isEquipmentId,
  MAX_PEOPLE,
  SLOT_MINUTES,
  TIME_OPTIONS,
} from "../constants";
import type { RoomFilters } from "../types";

type ParamsLike = { get(name: string): string | null };

/** 정책상 예약할 수 있는 날짜 범위: 오늘 ~ 14일 뒤 */
export function bookableDateRange(now = new Date()) {
  const min = toDateString(now);
  return { min, max: addDays(min, BOOKING_WINDOW_DAYS) };
}

/** 1회 예약 최대 칸 수 (5시간 = 30분 x 10칸) */
export const MAX_BOOKING_SLOTS = (MAX_BOOKING_HOURS * 60) / SLOT_MINUTES;

export const EMPTY_FILTERS: RoomFilters = {
  q: "",
  regions: [],
  date: null,
  start: null,
  end: null,
  people: null,
  equipment: [],
};

function list(value: string | null) {
  return value ? value.split(",").filter(Boolean) : [];
}

/** URL 쿼리 → 필터. 잘못된 값은 버린다 (클라이언트·서버 공용) */
export function parseFilters(params: ParamsLike): RoomFilters {
  const date = params.get("date");
  const { min, max } = bookableDateRange();
  const validDate = date && isValidDateString(date) && date >= min && date <= max ? date : null;
  const start = params.get("start");
  const end = params.get("end");
  const validTime =
    validDate &&
    start &&
    end &&
    TIME_OPTIONS.includes(start) &&
    TIME_OPTIONS.includes(end) &&
    start < end &&
    TIME_OPTIONS.indexOf(end) - TIME_OPTIONS.indexOf(start) <= MAX_BOOKING_SLOTS;
  const people = Number(params.get("people"));

  return {
    q: params.get("q")?.trim() ?? "",
    regions: list(params.get("region")).filter((id) => findRegionLabel(id) !== null),
    date: validDate,
    start: validTime ? start : null,
    end: validTime ? end : null,
    people: Number.isInteger(people) && people >= 1 && people <= MAX_PEOPLE ? people : null,
    equipment: list(params.get("equipment")).filter(isEquipmentId),
  };
}

/** 필터 → URL 쿼리. 비어 있는 값은 빼서 URL을 짧게 유지한다 */
export function toSearchParams(filters: RoomFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.regions.length) params.set("region", filters.regions.join(","));
  if (filters.date) params.set("date", filters.date);
  if (filters.date && filters.start && filters.end) {
    params.set("start", filters.start);
    params.set("end", filters.end);
  }
  if (filters.people) params.set("people", String(filters.people));
  if (filters.equipment.length) params.set("equipment", filters.equipment.join(","));
  return params;
}

export function hasAnyFilter(filters: RoomFilters) {
  return toSearchParams(filters).toString() !== "";
}

/** "12/20 (토)" */
export function formatDateLabel(date: string) {
  const d = parseDate(date);
  const day = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return `${d.getMonth() + 1}/${d.getDate()} (${day})`;
}
