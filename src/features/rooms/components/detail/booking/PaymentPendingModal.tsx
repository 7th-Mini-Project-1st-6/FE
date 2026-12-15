"use client";

import { Button, Modal } from "@/components/ui";
import { formatDuration, formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import type { BookingSummary } from "./types";

/**
 * 결제 단계 자리. 결제 수단이 정해지면 이 팝업을 결제 화면으로 바꾼다.
 * 정책: 결제가 끝나야 예약이 확정된다 (결제 전 신청 상태는 확정 예약이 아님)
 * TODO: 결제 → 예약 생성 API 호출 → 완료 화면
 */
export function PaymentPendingModal({
  summary,
  onClose,
}: {
  summary: BookingSummary;
  onClose: () => void;
}) {
  const rows: Array<[string, string]> = [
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

  return (
    <Modal
      open
      onClose={onClose}
      title="결제"
      footer={
        <Button size="lg" block variant="secondary" onClick={onClose}>
          닫기
        </Button>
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
        <p className="bg-surface text-sub mt-5 rounded-lg px-4 py-3 text-sm">
          결제 단계는 준비 중이에요. 결제가 끝나야 예약이 확정돼요.
        </p>
        <ul className="text-sub mt-4 list-disc space-y-1 pl-5 text-xs leading-5">
          {REFUND_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
