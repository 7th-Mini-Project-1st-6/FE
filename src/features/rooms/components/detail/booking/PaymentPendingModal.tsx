"use client";

import { Button, Modal } from "@/components/ui";
import { formatDuration, formatLongDate } from "@/lib/date";
import { REFUND_RULES } from "@/lib/policy";
import type { BookingSummary } from "./types";

/**
 * 결제 단계 자리. 결제 방식(크레딧 / 바로 결제)이 정해지면 이 팝업을 결제 화면으로 바꾼다.
 * TODO: 결제 후 예약 생성 API 호출 → 완료 화면
 */
export function PaymentPendingModal({
  summary,
  onClose,
}: {
  summary: BookingSummary;
  onClose: () => void;
}) {
  const rows =
    summary.type === "hourly"
      ? [
          ["예약 방식", "시간 단위"],
          ["날짜", formatLongDate(summary.date)],
          ["시간", `${summary.start} ~ ${summary.end} (${formatDuration(summary.hours)})`],
          ["인원", `${summary.people}명`],
        ]
      : [
          ["예약 방식", "월 단위"],
          ["기간", `${formatLongDate(summary.startDate)} ~ ${formatLongDate(summary.endDate)}`],
          ["개월 수", `${summary.months}개월`],
          ["인원", `${summary.people}명`],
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
        <dl className="grid grid-cols-[5rem_1fr] gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-sub">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <dt className="text-sub">결제 금액</dt>
          <dd className="font-bold">{summary.totalCredit.toLocaleString()} 크레딧</dd>
        </dl>
        <p className="bg-surface text-sub mt-5 rounded-lg px-4 py-3 text-sm">
          결제 단계는 준비 중이에요. 결제 방식이 정해지면 여기에서 결제가 진행돼요.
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
