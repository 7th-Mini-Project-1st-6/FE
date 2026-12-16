import "server-only";
import { getMe } from "@/features/member/server/member-repository";
import { EQUIPMENT } from "@/features/rooms/constants";
import { addWrittenReview } from "@/features/rooms/server/written-reviews";
import { addDays, toDateString } from "@/lib/date";
import { hashString } from "@/lib/random";
import { mockRooms } from "@/mocks/rooms";
import { getCancelInfo, reservationTimes } from "../policy";
import type {
  Reservation,
  ReservationListResponse,
  ReservationStatus,
  ReservationTab,
  ReviewInput,
} from "../types";

/**
 * 로그인한 회원의 예약 (서버 전용).
 * TODO(백엔드): 지금은 서버 메모리에 목업 예약을 두고 취소까지 처리한다. 서버를 다시 켜면 처음 상태로 돌아간다.
 * 실제 API가 생기면 세션 회원의 예약만 DB에서 읽도록 이 파일 안만 바꾸면 된다 (다른 회원 예약은 조회 불가).
 */

const PAGE_SIZE = 8;

const store = globalThis as unknown as { __meetroomReservations?: Reservation[] };

/** 오늘 기준 상대 날짜로 목업 예약을 만든다: 이용 예정 · 이용 완료 · 노쇼 · 취소 */
function seed(): Reservation[] {
  const today = toDateString(new Date());
  const plan: Array<{ day: number; start: number; hours: number; status: ReservationStatus }> = [
    { day: 0, start: 19, hours: 1.5, status: "CONFIRMED" },
    { day: 1, start: 10, hours: 2, status: "CONFIRMED" },
    { day: 2, start: 14, hours: 1, status: "CONFIRMED" },
    { day: 4, start: 9.5, hours: 3, status: "CONFIRMED" },
    { day: 6, start: 13, hours: 2, status: "CONFIRMED" },
    { day: 9, start: 16, hours: 0.5, status: "CONFIRMED" },
    { day: 12, start: 11, hours: 5, status: "CONFIRMED" },
    ...Array.from({ length: 14 }, (_, i) => ({
      day: -(i * 2 + 1),
      start: 9 + (i % 8),
      hours: 1 + (i % 3) * 0.5,
      status: (i === 3 || i === 9 ? "NO_SHOW" : "COMPLETED") as ReservationStatus,
    })),
    { day: 3, start: 15, hours: 2, status: "CANCELED" },
    { day: -2, start: 10, hours: 1, status: "CANCELED" },
    { day: -8, start: 18, hours: 2, status: "CANCELED" },
  ];

  return plan.map((p, i) => {
    const room = mockRooms[(i * 7) % mockRooms.length];
    const date = addDays(today, p.day);
    const h = hashString(`${room.id}|${date}`);
    const rentable = EQUIPMENT.filter((e) => room.equipment.includes(e.id));
    const rented = h % 3 === 0 && rentable.length ? [rentable[h % rentable.length]] : [];
    const equipmentPrice = rented.reduce((sum, e) => sum + e.pricePerHour * p.hours, 0);
    const toTime = (hour: number) =>
      `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
    const totalPrice = room.pricePerHour * p.hours + equipmentPrice;
    const canceled = p.status === "CANCELED";
    return {
      id: `R${date.replaceAll("-", "")}-${String(100 + i)}`,
      room: {
        id: room.id,
        name: room.name,
        branchName: room.branchName,
        floor: room.floor,
        address: room.address,
      },
      date,
      start: toTime(p.start),
      end: toTime(p.start + p.hours),
      people: Math.min(room.capacity, 2 + (h % 4)),
      equipment: rented.map((e) => ({ id: e.id, label: e.label, quantity: 1 })),
      totalPrice,
      status: p.status,
      canceledAt: canceled ? new Date(`${addDays(date, -3)}T12:00:00`).toISOString() : null,
      refundAmount: canceled ? (i % 2 ? totalPrice : 0) : null,
      // 오래된 이용 완료 예약 몇 개는 이미 후기를 쓴 상태로 둔다
      reviewed: p.status === "COMPLETED" && p.day <= -15 && i % 2 === 0,
    };
  });
}

function all(): Reservation[] {
  store.__meetroomReservations ??= seed();
  // 확정 예약은 끝나는 시각이 지나면 이용 완료로 본다 (체크인 기능은 아직 없음)
  const now = new Date();
  for (const r of store.__meetroomReservations) {
    if (r.status === "CONFIRMED" && reservationTimes(r).endAt <= now) r.status = "COMPLETED";
  }
  return store.__meetroomReservations;
}

const byStartAsc = (a: Reservation, b: Reservation) =>
  `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`);

export async function listMyReservations(
  tab: ReservationTab,
  cursor: string | null,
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
  const next = offset + PAGE_SIZE;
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
