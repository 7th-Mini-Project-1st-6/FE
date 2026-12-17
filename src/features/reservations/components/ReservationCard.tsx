"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { formatDuration, parseDate } from "@/lib/date";
import { getCancelInfo, isInUse, reservationTimes } from "../policy";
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
  onReview: (reservation: Reservation) => void;
};

/** 예약 한 건. 상태에 따라 변경 · 취소 · 후기 쓰기 버튼이 바뀐다 */
export function ReservationCard({ reservation: r, onCancel, onEdit, onReview }: Props) {
  const { startAt, endAt } = reservationTimes(r);
  const hours = (endAt.getTime() - startAt.getTime()) / 3_600_000;
  const inUse = isInUse(r);
  const cancel = getCancelInfo(r);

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
        <dt className="text-sub">결제 금액</dt>
        <dd className="font-semibold tabular-nums">{r.totalPrice.toLocaleString()}원</dd>
        {r.status === "CANCELED" && (
          <>
            <dt className="text-sub">환불</dt>
            <dd className="tabular-nums">
              {r.refundAmount ? `${r.refundAmount.toLocaleString()}원 환불` : "환불 없음"}
            </dd>
          </>
        )}
      </dl>

      {r.status === "NO_SHOW" && (
        <p className="text-danger mt-3 text-xs">
          시작 후 15분 안에 체크인하지 않아 노쇼로 처리됐어요. 취소 · 환불할 수 없어요.
        </p>
      )}

      {cancel.cancellable && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sub text-xs">
            {cancel.fullRefund
              ? "지금 취소하면 전액 환불돼요."
              : "시작까지 24시간이 남지 않아 지금 취소하면 환불되지 않아요."}
          </p>
          <div className="flex shrink-0 gap-2">
            {/* 변경도 시작 전 확정 예약만 (취소할 수 있는 예약과 같다) */}
            <Button variant="secondary" size="sm" onClick={() => onEdit(r)}>
              예약 변경
            </Button>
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
