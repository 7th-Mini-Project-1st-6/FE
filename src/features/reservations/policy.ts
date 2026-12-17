import { FULL_REFUND_HOURS } from "@/lib/policy";
import type { Reservation } from "./types";

/** 예약 시작 · 종료 시각 (로컬 시간) */
export function reservationTimes(r: Pick<Reservation, "date" | "start" | "end">) {
  return {
    startAt: new Date(`${r.date}T${r.start}:00`),
    endAt: new Date(`${r.date}T${r.end}:00`),
  };
}

export type CancelInfo =
  /** paid: 크레딧으로 결제한 예약인지 (결제 대기면 돌려받을 크레딧이 없다) */
  | { cancellable: true; refund: number; fullRefund: boolean; paid: boolean }
  | { cancellable: false; reason: string };

/**
 * 취소 · 환불 규정 (운영 정책 7장, 클라이언트 · 서버 공용)
 * - 시작 24시간 이상 전: 결제 금액 100% 환불
 * - 24시간 미만 · 당일: 취소는 되지만 환불 없음
 * - 시작 시각 이후 · 노쇼: 취소 불가
 * - 결제 대기 예약도 시작 전이면 취소할 수 있다 (결제 전이라 돌려받을 크레딧 없음)
 */
export function getCancelInfo(r: Reservation, now = new Date()): CancelInfo {
  if (r.status === "CANCELED") return { cancellable: false, reason: "이미 취소된 예약이에요." };
  if (r.status === "NO_SHOW") {
    return { cancellable: false, reason: "노쇼 처리된 예약은 취소하거나 환불받을 수 없어요." };
  }
  const { startAt } = reservationTimes(r);
  if (!isOpen(r) || now >= startAt) {
    return { cancellable: false, reason: "예약 시작 시각이 지나 취소할 수 없어요." };
  }
  if (r.status === "PENDING_PAYMENT") {
    return { cancellable: true, fullRefund: false, refund: 0, paid: false };
  }
  const hoursLeft = (startAt.getTime() - now.getTime()) / 3_600_000;
  const fullRefund = hoursLeft >= FULL_REFUND_HOURS;
  return { cancellable: true, fullRefund, refund: fullRefund ? r.totalPrice : 0, paid: true };
}

/** 아직 끝나지 않은 예약 (결제 대기 또는 확정) */
export function isOpen(r: Pick<Reservation, "status">) {
  return r.status === "PENDING_PAYMENT" || r.status === "CONFIRMED";
}

/** 결제 대기 예약을 지금 결제할 수 있는지 (시작 전이어야 한다) */
export function isPayable(r: Reservation, now = new Date()) {
  return r.status === "PENDING_PAYMENT" && reservationTimes(r).startAt > now;
}

/** 확정 예약이 지금 이용 중인지 (시작 ~ 종료 사이) */
export function isInUse(r: Reservation, now = new Date()) {
  const { startAt, endAt } = reservationTimes(r);
  return r.status === "CONFIRMED" && now >= startAt && now < endAt;
}
