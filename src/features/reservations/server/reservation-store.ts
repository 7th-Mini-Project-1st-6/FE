import "server-only";
import { EQUIPMENT } from "@/features/rooms/constants";
import { addDays, toDateString } from "@/lib/date";
import { hashString } from "@/lib/random";
import { mockRooms } from "@/mocks/rooms";
import { reservationTimes } from "../policy";
import type { Reservation, ReservationStatus } from "../types";

/**
 * 예약 저장소 (서버 전용, 목업).
 * 예약 API와 회의실 시간표 · 장비 재고가 같은 예약을 보도록 한곳에 둔다.
 * TODO(백엔드): 실제 API가 생기면 DB가 이 역할을 한다. 서버를 다시 켜면 처음 상태로 돌아간다.
 */

const store = globalThis as unknown as { __meetroomReservations?: Reservation[] };

/** 오늘 기준 상대 날짜로 목업 예약을 만든다: 이용 예정 · 결제 대기 · 이용 완료 · 노쇼 · 취소 */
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
    // 만들어 두고 아직 결제하지 않은 예약
    { day: 5, start: 15, hours: 1, status: "PENDING_PAYMENT" },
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
    const slots = p.hours * 2;
    const equipmentPrice = rented.reduce((sum, e) => sum + e.pricePer30min * slots, 0);
    const toTime = (hour: number) =>
      `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 ? "30" : "00"}`;
    const totalPrice = room.pricePer30min * slots + equipmentPrice;
    const canceled = p.status === "CANCELED";
    return {
      id: `R${date.replaceAll("-", "")}-${String(100 + i)}`,
      room: {
        id: room.id,
        name: room.name,
        floor: room.floor,
      },
      date,
      start: toTime(p.start),
      end: toTime(p.start + p.hours),
      people: Math.min(room.capacity, 2 + (h % 4)),
      equipments: rented.map((e) => ({ id: e.id, name: e.label, quantity: 1 })),
      totalPrice,
      status: p.status,
      paidAt:
        p.status === "PENDING_PAYMENT"
          ? null
          : new Date(`${addDays(date, -5)}T12:00:00`).toISOString(),
      canceledAt: canceled ? new Date(`${addDays(date, -3)}T12:00:00`).toISOString() : null,
      refundAmount: canceled ? (i % 2 ? totalPrice : 0) : null,
      // 오래된 이용 완료 예약 몇 개는 이미 후기를 쓴 상태로 둔다
      reviewed: p.status === "COMPLETED" && p.day <= -15 && i % 2 === 0,
    };
  });
}

export function all(): Reservation[] {
  store.__meetroomReservations ??= seed();
  // 확정 예약은 끝나는 시각이 지나면 이용 완료로 본다 (체크인 기능은 아직 없음)
  const now = new Date();
  for (const r of store.__meetroomReservations) {
    if (r.status === "CONFIRMED" && reservationTimes(r).endAt <= now) r.status = "COMPLETED";
  }
  return store.__meetroomReservations;
}

/** 새 예약 번호: R + 이용 날짜 + 일련번호 */
export function nextReservationId(date: string) {
  const list = all();
  return `R${date.replaceAll("-", "")}-${String(100 + list.length)}`;
}

/** 그 회의실 · 날짜의 확정 예약 (시간표에서 막을 칸) */
export function confirmedFor(roomId: string, date: string) {
  return all().filter((r) => r.status === "CONFIRMED" && r.room.id === roomId && r.date === date);
}

/** 그 날짜의 모든 확정 예약 (공용 장비 재고는 오피스 전체가 함께 쓴다) */
export function confirmedOnDate(date: string) {
  return all().filter((r) => r.status === "CONFIRMED" && r.date === date);
}
