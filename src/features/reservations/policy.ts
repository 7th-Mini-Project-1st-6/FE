import { CHANGE_MIN_HOURS, FULL_REFUND_HOURS } from "@/lib/policy";
import type { Reservation } from "./types";

/** 예약 시작 · 종료 시각 (로컬 시간) */
export function reservationTimes(r: Pick<Reservation, "date" | "start" | "end">) {
  return {
    startAt: new Date(`${r.date}T${r.start}:00`),
    endAt: new Date(`${r.date}T${r.end}:00`),
  };
}

const HOUR = 3_600_000;

/**
 * 크레딧을 모두 돌려받을 수 있는 마지막 시각.
 * 처음 예약과 변경 이력 중 가장 이른 시작 시각의 24시간 전 (변경해도 늦춰지지 않는다)
 */
export function refundDeadline(r: Pick<Reservation, "date" | "start" | "refundBaseStart">) {
  const start = reservationTimes({ ...r, end: r.start }).startAt;
  const base = r.refundBaseStart ? new Date(`${r.refundBaseStart}:00`) : start;
  return new Date(Math.min(start.getTime(), base.getTime()) - FULL_REFUND_HOURS * HOUR);
}

export type CancelInfo =
  /**
   * paid: 크레딧으로 결제한 예약인지 (결제 대기면 돌려받을 크레딧이 없다)
   * deadline: 크레딧을 모두 돌려받을 수 있는 마지막 시각
   */
  | { cancellable: true; refund: number; fullRefund: boolean; paid: boolean; deadline: Date }
  | { cancellable: false; reason: string };

/**
 * 취소 · 크레딧 반환 규정 (운영 정책 v2.1, 클라이언트 · 서버 공용)
 * - 시작까지 24시간 이상: 사용한 크레딧 100% 반환 (기준은 refundDeadline, 변경해도 늦춰지지 않음)
 * - 24시간 미만이고 시작 전: 취소는 되지만 반환 없음. 예약 당일인지는 보지 않는다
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
  const deadline = refundDeadline(r);
  if (r.status === "PENDING_PAYMENT") {
    return { cancellable: true, fullRefund: false, refund: 0, paid: false, deadline };
  }
  const fullRefund = now <= deadline;
  return {
    cancellable: true,
    fullRefund,
    refund: fullRefund ? r.totalAmount : 0,
    paid: true,
    deadline,
  };
}

/** 시작까지 24시간 이상 남았는지 (예약 변경 조건) */
export function isChangeableTime(startAt: Date, now = new Date()) {
  return startAt.getTime() - now.getTime() >= CHANGE_MIN_HOURS * HOUR;
}

export type ChangeInfo = { changeable: true } | { changeable: false; reason: string };

/** 예약 변경 가능 여부 (운영 정책 v2.1). 바꿀 시간도 24시간 이상 남아야 하는 건 서버가 다시 본다 */
export function getChangeInfo(r: Reservation, now = new Date()): ChangeInfo {
  if (!isOpen(r)) return { changeable: false, reason: "결제 대기 · 확정 예약만 바꿀 수 있어요." };
  if (!isChangeableTime(reservationTimes(r).startAt, now)) {
    return {
      changeable: false,
      reason: `시작까지 ${CHANGE_MIN_HOURS}시간이 남지 않아 바꿀 수 없어요.`,
    };
  }
  return { changeable: true };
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
