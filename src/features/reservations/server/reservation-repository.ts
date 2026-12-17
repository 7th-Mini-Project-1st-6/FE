import "server-only";
import { deductCredit, restoreCredit } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";
import { isSuspended } from "@/features/member/types";
import { TIME_OPTIONS } from "@/features/rooms/constants";
import { bookableDateRange, MAX_BOOKING_SLOTS } from "@/features/rooms/lib/filters";
import { getRoomAvailability, getRoomDetail } from "@/features/rooms/server/room-repository";
import { addWrittenReview } from "@/features/rooms/server/written-reviews";
import { isValidDateString } from "@/lib/date";
import { formatCredit } from "@/lib/credit";
import {
  getCancelInfo,
  getChangeInfo,
  isChangeableTime,
  isOpen,
  reservationTimes,
} from "../policy";
import { CHANGE_MIN_HOURS } from "@/lib/policy";
import type {
  Payment,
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
 * TODO(백엔드): 지금은 서버 메모리에 목업 예약을 두고 결제 · 취소까지 처리한다. 서버를 다시 켜면 처음 상태로 돌아간다.
 * 결제는 백엔드 feat/reservation-payment 와 같다: 유료 예약은 결제 대기로 만들어지고, 크레딧으로 결제하면 확정된다.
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
  const now = new Date();
  // 결제 대기 예약은 끝나는 시각 전까지 이용 예정에, 그 뒤에는 지난 예약에 둔다
  const pendingDone = (r: Reservation) =>
    r.status === "PENDING_PAYMENT" && reservationTimes(r).endAt <= now;
  const filtered =
    tab === "upcoming"
      ? list.filter((r) => isOpen(r) && !pendingDone(r)).sort(byStartAsc)
      : tab === "past"
        ? list
            .filter((r) => r.status === "COMPLETED" || r.status === "NO_SHOW" || pendingDone(r))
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

/** 취소 · 환불 규정에 따라 취소한다. 24시간 이상 전이면 결제한 크레딧을 자동으로 돌려준다 */
export async function cancelMyReservation(id: string): Promise<CancelResult | null> {
  const r = all().find((x) => x.id === id);
  if (!r) return null;
  const info = getCancelInfo(r);
  if (!info.cancellable) return { ok: false, message: info.reason };
  const me = await getMe();
  if (me && info.refund > 0)
    restoreCredit(me.id, info.refund, `${r.room.name} 예약 취소 (${r.id})`);
  r.status = "CANCELED";
  r.canceledAt = new Date().toISOString();
  r.refundAmount = info.refund;
  return { ok: true, reservation: r };
}

/**
 * 결제 내역 (백엔드 GET /api/reservations/{id}/payments).
 * 목업은 예약에 결제 시각만 두고 여기서 내역 모양으로 만든다
 */
export async function listPayments(id: string): Promise<Payment[] | null> {
  const r = all().find((x) => x.id === id);
  if (!r) return null;
  const payment = toPayment(r);
  return payment ? [payment] : [];
}

/** 예약 한 건의 결제 기록 (결제하지 않았으면 null). 백엔드 PaymentResponse 와 같은 모양 */
function toPayment(r: Reservation): Payment | null {
  if (!r.paidAt) return null;
  const refunded = r.status === "CANCELED" && !!r.refundAmount;
  return {
    id: `${r.id}-P1`,
    reservationId: r.id,
    amount: r.totalPrice,
    status: refunded ? "REFUNDED" : "PAID",
    paidAt: r.paidAt,
    refundedAmount: refunded ? (r.refundAmount ?? 0) : 0,
    refundedAt: refunded ? r.canceledAt : null,
    createdAt: r.paidAt,
    updatedAt: (refunded && r.canceledAt) || r.paidAt,
  };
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
  /** Pro 기간에 무료로 잡은 1인 좌석 */
  proFree: boolean;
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
  // Pro 기간에는 1인 좌석이 무료 (회의실 · 장비는 Basic과 같은 요금)
  const proFree = room.type === "SEAT" && me?.grade === "PRO";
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
  // 1인 좌석은 이용 시간 제한이 없고, 회의실 · 장비는 1회 최대 5시간
  if (room.type !== "SEAT" && to - from > MAX_BOOKING_SLOTS) {
    return fail(400, "회의실은 1회 최대 5시간까지 예약할 수 있어요.");
  }
  if (room.type === "SEAT" && input.equipments?.length) {
    return fail(400, "공용 장비는 회의실 예약과 함께만 빌릴 수 있어요.");
  }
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

  // 요금은 30분 칸 수 x 30분당 요금 (장비는 수량만큼)
  const slots = to - from;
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
    equipmentPrice += stock.pricePer30min * quantity * slots;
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
    value: {
      room,
      rentals,
      proFree,
      totalPrice: (proFree ? 0 : room.pricePer30min * slots) + equipmentPrice,
    },
  };
}

/**
 * 예약 등록 (운영 정책 v1.2).
 * 유료 예약은 결제 대기(PENDING_PAYMENT)로 만들어지고 payReservation 으로 결제해야 확정된다.
 * 0원 예약은 바로 확정된다 (백엔드와 같음)
 */
export async function createReservation(
  input: ReservationInput,
  now = new Date(),
): Promise<CreateResult> {
  const checked = await checkBooking(input, now);
  if (!checked.ok) return checked;
  const { room, rentals, totalPrice, proFree } = checked.value;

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
    proFree,
    status: totalPrice > 0 ? "PENDING_PAYMENT" : "CONFIRMED",
    paidAt: null,
    canceledAt: null,
    refundAmount: null,
    reviewed: false,
  };
  all().push(reservation);
  return { ok: true, reservation };
}

/**
 * 크레딧 결제 (백엔드 POST /api/reservations/{id}/payment).
 * 결제 대기 예약만, 시작 전에, 예약 규칙을 다시 확인한 뒤 크레딧을 빼고 확정한다.
 * 크레딧이 모자라면 409 이고 예약은 결제 대기로 남는다.
 * 백엔드처럼 예약이 아니라 결제 기록을 돌려준다 (확정은 예약을 다시 불러와 확인)
 */
export type PayResult =
  { ok: true; payment: Payment } | { ok: false; status: 400 | 403 | 404 | 409; message: string };

export async function payReservation(id: string, now = new Date()): Promise<PayResult> {
  const r = all().find((x) => x.id === id);
  if (!r) return fail(404, "예약을 찾을 수 없어요.");
  if (r.status === "CONFIRMED") return fail(409, "이미 결제한 예약이에요.");
  if (r.status !== "PENDING_PAYMENT") return fail(409, "결제할 수 없는 예약이에요.");

  const checked = await checkBooking(
    {
      roomId: r.room.id,
      date: r.date,
      start: r.start,
      end: r.end,
      people: r.people,
      equipments: r.equipments.map((e) => ({ equipmentId: e.id, quantity: e.quantity })),
    },
    now,
    id,
  );
  if (!checked.ok) return checked;

  const me = await getMe();
  if (!me) return fail(403, "로그인이 필요해요.");
  if (!deductCredit(me.id, r.totalPrice, "PAYMENT", `${r.room.name} 예약 결제 (${r.id})`)) {
    return fail(
      409,
      `보유 크레딧이 부족해요. (필요 ${formatCredit(r.totalPrice)}, 보유 ${formatCredit(me.creditBalance ?? 0)})`,
    );
  }
  r.status = "CONFIRMED";
  r.paidAt = now.toISOString();
  return { ok: true, payment: toPayment(r)! };
}

/**
 * 예약 변경 (백엔드 PATCH /api/reservations/{id}, 운영 정책 v2.1).
 * - 결제 대기 · 확정 예약만, 같은 회의실 안에서 날짜 · 시간 · 인원 · 장비를 바꾼다
 * - 지금 예약과 바꿀 예약 모두 시작까지 24시간 이상 남아야 한다
 * - 취소 기준(refundBaseStart)은 가장 이른 시작 시각으로 남아 뒤로 밀리지 않는다
 * - 확정 예약은 결제 금액이 달라지면 바꿀 수 없다 (409). 다르면 취소 후 다시 예약
 * - 결제 대기 예약은 금액이 달라져도 된다 (결제할 금액이 바뀐다)
 */
export async function updateReservation(
  id: string,
  input: ReservationUpdateInput,
  now = new Date(),
): Promise<CreateResult> {
  const r = all().find((x) => x.id === id);
  if (!r) return fail(404, "예약을 찾을 수 없어요.");
  const change = getChangeInfo(r, now);
  if (!change.changeable) return fail(409, change.reason);
  if (!isChangeableTime(reservationTimes({ ...input, end: input.start }).startAt, now)) {
    return fail(409, `바꿀 예약도 시작까지 ${CHANGE_MIN_HOURS}시간 이상 남아야 해요.`);
  }

  // Pro 기간에 무료로 잡은 1인 좌석은 Pro 가 끝나면 바꿀 수 없다 (취소 뒤 새 예약은 지금 요금)
  if (r.proFree && (await getMe())?.grade !== "PRO") {
    return fail(
      409,
      "Pro 기간이 끝나 무료 1인 좌석 예약은 바꿀 수 없어요. 취소한 뒤 새로 예약하면 지금 요금이 적용돼요.",
    );
  }

  const checked = await checkBooking({ ...input, roomId: r.room.id }, now, id);
  if (!checked.ok) return checked;
  const { rentals, totalPrice } = checked.value;
  if (r.status === "CONFIRMED" && totalPrice !== r.totalPrice) {
    return fail(409, "요금이 달라지는 변경은 할 수 없어요. 취소한 뒤 다시 예약해 주세요.");
  }

  // 취소 기준은 처음 예약과 변경 이력 중 가장 이른 시작 시각으로 고정한다
  const before = `${r.date}T${r.start}`;
  const after = `${input.date}T${input.start}`;
  r.refundBaseStart = [r.refundBaseStart ?? before, before, after].sort()[0];
  r.date = input.date;
  r.start = input.start;
  r.end = input.end;
  r.people = input.people;
  r.equipments = rentals;
  r.totalPrice = totalPrice;
  return { ok: true, reservation: r };
}
