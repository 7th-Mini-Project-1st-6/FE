"use client";

import { useRouter } from "next/navigation";
import { Button, Modal } from "@/components/ui";
import { useCreateReservation } from "@/features/reservations/hooks/useCreateReservation";
import { formatDuration, formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import type { RoomDetail } from "../../../types";
import type { BookingSummary } from "./types";

/**
 * 결제 확인. 결제하기를 누르면 예약을 만들고 예약 완료 화면으로 간다.
 * TODO(결제): PG가 정해지면 테스트 결제 자리를 실제 결제창으로 바꾸고, 결제가 끝난 뒤 예약을 확정한다.
 */
export function PaymentModal({
  room,
  summary,
  onClose,
}: {
  room: Pick<RoomDetail, "id" | "name" | "branchName">;
  summary: BookingSummary;
  onClose: () => void;
}) {
  const router = useRouter();
  const create = useCreateReservation();
  // 성공하면 완료 화면으로 넘어갈 때까지 버튼을 계속 막는다
  const busy = create.isPending || create.isSuccess;

  const rows: Array<[string, string]> = [
    ["공간", `${room.branchName} ${room.name}`],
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

  function pay() {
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
          // 팝업을 닫고 이동한다 (뒤로 가기로 돌아왔을 때 결제 팝업이 다시 뜨지 않게)
          onClose();
          router.push(`/reservations/${reservation.id}/complete`);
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
          <Button size="lg" block disabled={busy} onClick={pay}>
            {busy ? "결제하는 중…" : `${summary.totalPrice.toLocaleString()}원 결제하기`}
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
            <dd className="tabular-nums">{summary.totalPrice.toLocaleString()}원</dd>
          </div>
        </dl>

        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold">결제 수단</p>
          <div className="border-accent bg-accent-soft rounded-lg border px-4 py-3 text-sm">
            <p className="font-semibold">테스트 결제</p>
            <p className="text-sub mt-0.5 text-xs">
              실제로 결제되지 않아요. 결제 수단은 준비 중이에요.
            </p>
          </div>
        </div>

        {create.isError && (
          <p role="alert" className="text-danger mt-4 text-sm">
            {create.error.message}
          </p>
        )}

        <ul className="text-sub mt-4 list-disc space-y-1 pl-5 text-xs leading-5">
          <li>결제가 끝나면 예약이 확정돼요.</li>
          {REFUND_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
