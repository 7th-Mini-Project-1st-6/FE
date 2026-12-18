"use client";

import { Button, Modal } from "@/components/ui";
import { formatCredit } from "@/lib/credit";
import { formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import { usePayReservation } from "../hooks/usePayReservation";
import { isPayable } from "../policy";
import type { Reservation } from "../types";
import { CreditPayment, useCreditCheck } from "./CreditPayment";

/** 예약 현황의 결제 대기 예약을 크레딧으로 결제한다. 성공하면 확정되고 팝업이 닫힌다 */
export function PayReservationModal({
  reservation: r,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const payment = usePayReservation();
  const credit = useCreditCheck(r.totalAmount);
  const payable = isPayable(r);
  const busy = payment.isPending || payment.isSuccess;

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title="크레딧 결제"
      footer={
        <div className="flex gap-2">
          <Button
            size="lg"
            variant="secondary"
            className="w-28 shrink-0"
            disabled={busy}
            onClick={onClose}
          >
            닫기
          </Button>
          <Button
            size="lg"
            block
            disabled={busy || !payable || !credit.enough}
            onClick={() =>
              payment.mutate({ id: r.id, roomId: r.room.id, date: r.date }, { onSuccess: onClose })
            }
          >
            {busy ? "결제하는 중…" : `${formatCredit(r.totalAmount)} 결제하기`}
          </Button>
        </div>
      }
    >
      <div className="space-y-5 px-5 py-5">
        <div className="text-sm">
          <p className="font-bold">
            {r.room.name} ({r.room.floor}층)
          </p>
          <p className="text-sub mt-1">
            {formatLongDate(r.date)} {r.start} ~ {r.end} · {r.people}명
          </p>
        </div>

        <div className="flex justify-between text-base font-bold">
          <span>결제 금액</span>
          <span className="tabular-nums">{formatCredit(r.totalAmount)}</span>
        </div>

        <CreditPayment amount={r.totalAmount} />

        {!payable && <p className="text-danger text-sm">예약 시작 시각이 지나 결제할 수 없어요.</p>}
        {payment.isError && (
          <p role="alert" className="text-danger text-sm">
            {payment.error.message}
          </p>
        )}

        <ul className="text-sub list-disc space-y-1 pl-5 text-xs leading-5">
          <li>
            결제하면 예약이 확정되고 시간이 잡혀요. 그 전에는 다른 사람이 먼저 예약할 수 있어요.
          </li>
          {REFUND_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
