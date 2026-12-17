import "server-only";
import { getMe } from "@/features/member/server/member-repository";
import { isSuspended } from "@/features/member/types";
import { SLOT_MINUTES, TIME_OPTIONS } from "@/features/rooms/constants";
import { bookableDateRange, MAX_BOOKING_SLOTS } from "@/features/rooms/lib/filters";
import { getRoomAvailability, getRoomDetail } from "@/features/rooms/server/room-repository";
import { addWrittenReview } from "@/features/rooms/server/written-reviews";
import { isValidDateString } from "@/lib/date";
import { getCancelInfo, reservationTimes } from "../policy";
import type {
  Reservation,
  ReservationInput,
  ReservationListResponse,
  ReservationTab,
  ReservationUpdateInput,
  ReviewInput,
} from "../types";
import { all, nextReservationId } from "./reservation-store";

/**
 * 로그인한 회원의 예약 (서버 전용).
 * TODO(백엔드): 지금은 서버 메모리에 목업 예약을 두고 취소까지 처리한다. 서버를 다시 켜면 처음 상태로 돌아간다.
 * 실제 API가 생기면 세션 회원의 예약만 DB에서 읽도록 이 파일 안만 바꾸면 된다 (다른 회원 예약은 조회 불가).
 */

const PAGE_SIZE = 8;

const byStartAsc = (a: Reservation, b: Reservation) =>
  `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`);

export async function listMyReservations(
  tab: ReservationTab,
  cursor: string | null,
  size: number | null = null,
): Promise<ReservationListResponse> {
  const list = all();
  const filtered =
    tab === "upcoming"
      ? list.filter((r) => r.status === "CONFIRMED").sort(byStartAsc)
      : tab === "past"
        ? list
            .filter((r) => r.status === "COMPLETED" || r.status === "NO_SHOW")
            .sort((a, b) => byStartAsc(b, a))
        : list.filter((r) => r.status === "CANCELED").sort((a, b) => byStartAsc(b, a));
  const offset = Math.max(0, Number(cursor) || 0);
  const next = offset + (size ?? PAGE_SIZE);
  return {
    items: filtered.slice(offset, next),
    nextCursor: next < filtered.length ? String(next) : null,
    total: filtered.length,
  };
}

export type CancelResult = { ok: true; reservation: Reservation } | { ok: false; message: string };

/** 취소 · 환불 규정에 따라 취소한다 */
export async function cancelMyReservation(id: string): Promise<CancelResult | null> {
  const r = all().find((x) => x.id === id);
  if (!r) return null;
  const info = getCancelInfo(r);
  if (!info.cancellable) return { ok: false, message: info.reason };
  r.status = "CANCELED";
  r.canceledAt = new Date().toISOString();
  r.refundAmount = info.refund;
  return { ok: true, reservation: r };
}

export type ReviewResult = { ok: true; reservation: Reservation } | { ok: false; message: string };

/** 이용 완료한 예약에 후기를 남긴다. 예약 하나에 한 번만 */
export async function writeReview(id: string, input: ReviewInput): Promise<ReviewResult | null> {
  const r = all().find((x) => x.id === id);
  if (!r) return null;
  if (r.status !== "COMPLETED") {
    return { ok: false, message: "이용을 마친 예약에만 후기를 쓸 수 있어요." };
  }
  if (r.reviewed) return { ok: false, message: "이미 후기를 쓴 예약이에요." };
  const me = await getMe();
  addWrittenReview(r.room.id, {
    id: `${r.id}-review`,
    nickname: me?.nickname ?? "회원",
    rating: input.rating,
    content: input.content.trim(),
    usedAt: r.date,
  });
  r.reviewed = true;
  return { ok: true, reservation: r };
}

/** 내 예약 한 건. 없으면 null (다른 회원 예약도 null) */
export async function getMyReservation(id: string): Promise<Reservation | null> {
  return all().find((r) => r.id === id) ?? null;
}

export type CreateResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; status: 400 | 403 | 404 | 409; message: string };

type Fail = Extract<CreateResult, { ok: false }>;

const fail = (status: Fail["status"], message: string): Fail => ({
  ok: false,
  status,
  message,
});

type Checked = {
  room: NonNullable<Awaited<ReturnType<typeof getRoomDetail>>>;
  rentals: Reservation["equipments"];
  totalPrice: number;
};

/**
 * 예약 규칙 확인 (등록 · 변경 공용). 금액은 화면이 보낸 값이 아니라 서버에서 다시 계산한다.
 * excludeId: 변경 중인 내 예약. 그 예약이 쓰던 칸 · 장비, 겹침 검사에서 뺀다
 */
async function checkBooking(
  input: ReservationInput,
  now: Date,
  excludeId?: string,
): Promise<{ ok: true; value: Checked } | Fail> {
  const room = await getRoomDetail(input.roomId);
  if (!room) return fail(404, "공간을 찾을 수 없어요.");

  const me = await getMe();
  if (me && isSuspended(me, now)) {
    return fail(403, "노쇼 누적으로 이용이 정지돼 예약하거나 바꿀 수 없어요.");
  }

  // 날짜 · 시간 규칙
  const { min, max } = bookableDateRange(now);
  if (!isValidDateString(input.date) || input.date < min || input.date > max) {
    return fail(400, "오늘부터 14일 뒤까지만 예약할 수 있어요.");
  }
  const from = TIME_OPTIONS.indexOf(input.start);
  const to = TIME_OPTIONS.indexOf(input.end);
  if (from < 0 || to < 0 || to <= from) return fail(400, "이용 시간을 다시 골라 주세요.");
  if (to - from > MAX_BOOKING_SLOTS) return fail(400, "1회 예약은 최대 5시간까지 할 수 있어요.");
  if (reservationTimes(input).startAt <= now) {
    return fail(400, "이미 시작한 시간은 예약할 수 없어요.");
  }
  if (!Number.isInteger(input.people) || input.people < 1 || input.people > room.capacity) {
    return fail(400, `인원은 1~${room.capacity}명으로 골라 주세요.`);
  }

  // 시간표 · 장비 재고 (다른 사람 예약 포함)
  const availability = await getRoomAvailability(room.id, input.date, excludeId);
  if (!availability) return fail(404, "공간을 찾을 수 없어요.");
  const range = Array.from({ length: to - from }, (_, k) => from + k);
  if (!range.every((i) => availability.slots[i]?.available)) {
    return fail(409, "방금 다른 예약이 들어온 시간이에요. 시간을 다시 골라 주세요.");
  }

  const hours = ((to - from) * SLOT_MINUTES) / 60;
  const rentals: Reservation["equipments"] = [];
  let equipmentPrice = 0;
  for (const { equipmentId, quantity } of input.equipments ?? []) {
    const stock = availability.equipments.find((e) => e.id === equipmentId);
    if (!stock) return fail(400, "이 공간에서 빌릴 수 없는 장비가 있어요.");
    if (!Number.isInteger(quantity) || quantity < 1) {
      return fail(400, "장비 수량을 다시 골라 주세요.");
    }
    const available = Math.min(...range.map((i) => stock.remaining[i]));
    if (quantity > available) {
      return fail(409, `${stock.name}는 이 시간에 ${available}개까지 빌릴 수 있어요.`);
    }
    rentals.push({ id: stock.id, name: stock.name, quantity });
    equipmentPrice += stock.pricePerHour * quantity * hours;
  }

  // 내 다른 예약과 겹치는지
  const { startAt, endAt } = reservationTimes(input);
  const overlap = all().some((r) => {
    if (r.status !== "CONFIRMED" || r.id === excludeId) return false;
    const t = reservationTimes(r);
    return t.startAt < endAt && startAt < t.endAt;
  });
  if (overlap) return fail(409, "같은 시간에 이미 다른 예약이 있어요.");

  return {
    ok: true,
    value: { room, rentals, totalPrice: room.pricePerHour * hours + equipmentPrice },
  };
}

/** 예약 등록 (운영 정책 v1.2). 결제는 아직 목업이라 등록하면 바로 확정(CONFIRMED)된다 */
export async function createReservation(
  input: ReservationInput,
  now = new Date(),
): Promise<CreateResult> {
  const checked = await checkBooking(input, now);
  if (!checked.ok) return checked;
  const { room, rentals, totalPrice } = checked.value;

  const reservation: Reservation = {
    id: nextReservationId(input.date),
    room: {
      id: room.id,
      name: room.name,
      floor: room.floor,
    },
    date: input.date,
    start: input.start,
    end: input.end,
    people: input.people,
    equipments: rentals,
    totalPrice,
    status: "CONFIRMED",
    canceledAt: null,
    refundAmount: null,
    reviewed: false,
  };
  all().push(reservation);
  return { ok: true, reservation };
}

/**
 * 예약 변경 (백엔드 PATCH /api/reservations/{id} 와 같은 규칙).
 * - 시작 전 확정 예약만, 같은 회의실 안에서 날짜 · 시간 · 인원 · 장비를 바꾼다
 * - 결제 금액이 달라지면 바꿀 수 없다 (409). 다르면 취소 후 다시 예약
 */
export async function updateReservation(
  id: string,
  input: ReservationUpdateInput,
  now = new Date(),
): Promise<CreateResult> {
  const r = all().find((x) => x.id === id);
  if (!r) return fail(404, "예약을 찾을 수 없어요.");
  if (r.status !== "CONFIRMED") return fail(409, "확정된 예약만 바꿀 수 있어요.");
  if (reservationTimes(r).startAt <= now) {
    return fail(409, "예약 시작 시각이 지나 바꿀 수 없어요.");
  }

  const checked = await checkBooking({ ...input, roomId: r.room.id }, now, id);
  if (!checked.ok) return checked;
  const { rentals, totalPrice } = checked.value;
  if (totalPrice !== r.totalPrice) {
    return fail(409, "요금이 달라지는 변경은 할 수 없어요. 취소한 뒤 다시 예약해 주세요.");
  }

  r.date = input.date;
  r.start = input.start;
  r.end = input.end;
  r.people = input.people;
  r.equipments = rentals;
  return { ok: true, reservation: r };
}
