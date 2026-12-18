"use client";

import { Button, Modal } from "@/components/ui";
import { formatCredit } from "@/lib/credit";
import { formatDateTime, formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import { useCancelReservation } from "../hooks/useCancelReservation";
import { getCancelInfo } from "../policy";
import type { Reservation } from "../types";

/** 취소할 예약과 돌려받을 크레딧을 보여 주고 한 번 더 확인받는다 */
export function CancelReservationModal({
  reservation: r,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const cancel = useCancelReservation();
  const info = getCancelInfo(r);

  return (
    <Modal
      open
      onClose={onClose}
      title="예약 취소"
      footer={
        <div className="flex gap-2">
          <Button size="lg" variant="secondary" block onClick={onClose}>
            닫기
          </Button>
          <Button
            size="lg"
            block
            disabled={!info.cancellable || cancel.isPending}
            onClick={() => cancel.mutate(r.id, { onSuccess: onClose })}
          >
            {cancel.isPending ? "취소하는 중…" : "취소하기"}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 px-5 py-5">
        <div className="text-sm">
          <p className="font-bold">{r.room.name}</p>
          <p className="text-sub mt-1">
            {formatLongDate(r.date)} {r.start} ~ {r.end} · {r.people}명
          </p>
        </div>

        {info.cancellable && !info.paid ? (
          <p className="bg-surface text-sub rounded-xl px-4 py-3 text-sm">
            아직 결제하지 않은 예약이라 취소해도 빠지는 크레딧이 없어요.
          </p>
        ) : info.cancellable && r.totalAmount === 0 ? (
          <p className="bg-surface text-sub rounded-xl px-4 py-3 text-sm">
            무료 예약이라 취소해도 빠지거나 돌려받는 크레딧이 없어요.
          </p>
        ) : info.cancellable ? (
          <dl className="bg-surface space-y-1.5 rounded-xl px-4 py-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-sub">모두 돌려받는 기한</dt>
              <dd className="tabular-nums">{formatDateTime(info.deadline)}까지</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sub">결제한 크레딧</dt>
              <dd className="tabular-nums">{formatCredit(r.totalAmount)}</dd>
            </div>
            <div className="flex justify-between text-base font-bold">
              <dt>돌려받을 크레딧</dt>
              <dd className={info.fullRefund ? "tabular-nums" : "text-danger tabular-nums"}>
                {formatCredit(info.refund)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-danger text-sm">{info.reason}</p>
        )}

        {cancel.isError && <p className="text-danger text-sm">{cancel.error.message}</p>}

        <ul className="text-sub list-disc space-y-1 pl-5 text-xs leading-5">
          {REFUND_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
