"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { formatCredit } from "@/lib/credit";
import { formatDateTime, formatDuration, parseDate } from "@/lib/date";
import { getCancelInfo, getChangeInfo, isInUse, isPayable, reservationTimes } from "../policy";
import type { Reservation } from "../types";
import { ReservationStatusBadge } from "./ReservationStatusBadge";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function formatDate(date: string) {
  const d = parseDate(date);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

type Props = {
  reservation: Reservation;
  onCancel: (reservation: Reservation) => void;
  onEdit: (reservation: Reservation) => void;
  onPay: (reservation: Reservation) => void;
  onReview: (reservation: Reservation) => void;
};

/** 예약 한 건. 상태에 따라 결제 · 변경 · 취소 · 후기 쓰기 버튼이 바뀐다 */
export function ReservationCard({ reservation: r, onCancel, onEdit, onPay, onReview }: Props) {
  const { startAt, endAt } = reservationTimes(r);
  const hours = (endAt.getTime() - startAt.getTime()) / 3_600_000;
  const inUse = isInUse(r);
  const cancel = getCancelInfo(r);
  const change = getChangeInfo(r);
  const pending = r.status === "PENDING_PAYMENT";

  return (
    <article className="border-border rounded-2xl border p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <ReservationStatusBadge status={inUse ? "IN_USE" : r.status} />
        <span className="text-sub text-xs tabular-nums">{r.id}</span>
      </div>

      <Link href={`/rooms/${r.room.id}`} className="mt-3 block hover:underline">
        <h2 className="text-base font-bold">{r.room.name}</h2>
      </Link>
      <p className="text-sub mt-0.5 text-xs">{r.room.floor}층</p>

      <dl className="mt-3 grid grid-cols-[4.5rem_1fr] gap-y-1.5 text-sm">
        <dt className="text-sub">이용 일시</dt>
        <dd>
          {formatDate(r.date)} {r.start} ~ {r.end}{" "}
          <span className="text-sub">({formatDuration(hours)})</span>
        </dd>
        <dt className="text-sub">인원</dt>
        <dd>{r.people}명</dd>
        {r.equipments.length > 0 && (
          <>
            <dt className="text-sub">대여 장비</dt>
            <dd>{r.equipments.map((e) => `${e.name} ${e.quantity}개`).join(", ")}</dd>
          </>
        )}
        <dt className="text-sub">{r.paidAt ? "결제 금액" : "결제할 금액"}</dt>
        <dd className="font-semibold tabular-nums">{formatCredit(r.totalPrice)}</dd>
        {r.status === "CANCELED" && r.paidAt && (
          <>
            <dt className="text-sub">환불</dt>
            <dd className="tabular-nums">
              {r.refundAmount ? `${formatCredit(r.refundAmount)} 돌려받음` : "돌려받은 크레딧 없음"}
            </dd>
          </>
        )}
      </dl>

      {r.status === "NO_SHOW" && (
        <p className="text-danger mt-3 text-xs">
          시작 후 15분 안에 체크인하지 않아 노쇼로 처리됐어요. 취소 · 환불할 수 없어요.
        </p>
      )}

      {pending && (
        <p className="text-danger mt-3 text-xs">
          {isPayable(r)
            ? "아직 결제하지 않아 시간이 잡히지 않았어요. 다른 사람이 먼저 예약할 수 있어요."
            : "결제하지 않은 채 시작 시각이 지났어요."}
        </p>
      )}

      {cancel.cancellable && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sub text-xs">
            {!cancel.paid
              ? "결제 전이라 취소해도 빠지는 크레딧이 없어요."
              : cancel.fullRefund
                ? `${formatDateTime(cancel.deadline)}까지 취소하면 크레딧을 모두 돌려받아요.`
                : "반환 기한이 지나 지금 취소하면 크레딧을 돌려받을 수 없어요."}
            {!pending && !change.changeable && (
              <>
                <br />
                {change.reason}
              </>
            )}
          </p>
          <div className="flex shrink-0 gap-2">
            {pending ? (
              <Button size="sm" onClick={() => onPay(r)}>
                결제하기
              </Button>
            ) : (
              // 변경은 시작까지 24시간 이상 남은 예약만
              change.changeable && (
                <Button variant="secondary" size="sm" onClick={() => onEdit(r)}>
                  예약 변경
                </Button>
              )
            )}
            <Button variant="secondary" size="sm" onClick={() => onCancel(r)}>
              예약 취소
            </Button>
          </div>
        </div>
      )}

      {r.status === "COMPLETED" && (
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" size="sm" disabled={r.reviewed} onClick={() => onReview(r)}>
            {r.reviewed ? "후기 작성 완료" : "후기 쓰기"}
          </Button>
        </div>
      )}
    </article>
  );
}
