"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { CreditPayment, useCreditCheck } from "@/features/reservations/components/CreditPayment";
import { useCreateReservation } from "@/features/reservations/hooks/useCreateReservation";
import { usePayReservation } from "@/features/reservations/hooks/usePayReservation";
import { formatCredit } from "@/lib/credit";
import { formatDuration, formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import type { RoomDetail } from "../../../types";
import type { BookingSummary } from "./types";

/**
 * 결제 확인 (백엔드 feat/reservation-payment 흐름).
 * 결제하기를 누르면 예약을 만들고(결제 대기) 이어서 크레딧으로 결제해 확정한 뒤 예약 완료 화면으로 간다.
 * 결제만 실패하면 만든 예약은 결제 대기로 남고, 다시 누르면 그 예약을 결제한다 (예약을 또 만들지 않는다).
 */
export function PaymentModal({
  room,
  summary,
  onClose,
}: {
  room: Pick<RoomDetail, "id" | "name" | "floor">;
  summary: BookingSummary;
  onClose: () => void;
}) {
  const router = useRouter();
  const create = useCreateReservation();
  const payment = usePayReservation();
  const credit = useCreditCheck(summary.totalPrice);
  // 만들어 둔 결제 대기 예약 (결제만 다시 시도할 때 쓴다)
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // 성공하면 완료 화면으로 넘어갈 때까지 버튼을 계속 막는다
  const busy = create.isPending || payment.isPending || done;
  const error = payment.error ?? (pendingId ? null : create.error);

  const rows: Array<[string, string]> = [
    ["공간", `${room.name} (${room.floor}층)`],
    ["날짜", formatLongDate(summary.date)],
    ["시간", `${summary.start} ~ ${summary.end} (${formatDuration(summary.hours)})`],
    ["인원", `${summary.people}명`],
    [
      "공용 장비",
      summary.equipment.length
        ? summary.equipment.map((e) => `${e.label} ${e.quantity}개`).join(", ")
        : "없음",
    ],
  ];
  const prices: Array<[string, number]> = [
    ["공간 이용 요금", summary.roomPrice],
    ...(summary.equipmentPrice
      ? [["장비 대여 요금", summary.equipmentPrice] as [string, number]]
      : []),
  ];

  function finish(id: string) {
    setDone(true);
    // 팝업을 닫고 이동한다 (뒤로 가기로 돌아왔을 때 결제 팝업이 다시 뜨지 않게)
    onClose();
    router.push(`/reservations/${id}/complete`);
  }

  function payFor(id: string) {
    payment.mutate(
      { id, roomId: room.id, date: summary.date },
      { onSuccess: (reservation) => finish(reservation.id) },
    );
  }

  function pay() {
    if (pendingId) return payFor(pendingId);
    create.mutate(
      {
        roomId: room.id,
        date: summary.date,
        start: summary.start,
        end: summary.end,
        people: summary.people,
        equipments: summary.equipment.map((e) => ({ equipmentId: e.id, quantity: e.quantity })),
      },
      {
        onSuccess: (reservation) => {
          // 0원 예약은 결제 없이 바로 확정된다
          if (reservation.status === "CONFIRMED") return finish(reservation.id);
          setPendingId(reservation.id);
          payFor(reservation.id);
        },
      },
    );
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title="결제"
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
          <Button size="lg" block disabled={busy || !credit.enough} onClick={pay}>
            {busy ? "결제하는 중…" : `${formatCredit(summary.totalPrice)} 결제하기`}
          </Button>
        </div>
      }
    >
      <div className="px-5 py-5">
        <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sub">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <dl className="border-border mt-4 space-y-1.5 border-t pt-4 text-sm">
          {prices.map(([k, v]) => (
            <div key={k} className="flex justify-between">
              <dt className="text-sub">{k}</dt>
              <dd className="tabular-nums">{v.toLocaleString()}원</dd>
            </div>
          ))}
          <div className="flex justify-between pt-1 text-base font-bold">
            <dt>결제 금액</dt>
            <dd className="tabular-nums">{formatCredit(summary.totalPrice)}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <CreditPayment amount={summary.totalPrice} />
        </div>

        {error && (
          <div role="alert" className="text-danger mt-4 text-sm">
            <p>{error.message}</p>
            {pendingId && (
              <p className="text-sub mt-1 text-xs">
                예약은 &lsquo;결제 대기&rsquo;로 남아 있어요. 다시 결제하거나, 예약 현황에서 결제 ·
                취소할 수 있어요.
              </p>
            )}
          </div>
        )}

        <ul className="text-sub mt-4 list-disc space-y-1 pl-5 text-xs leading-5">
          <li>크레딧 결제가 끝나야 예약이 확정되고 시간이 잡혀요.</li>
          {REFUND_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
