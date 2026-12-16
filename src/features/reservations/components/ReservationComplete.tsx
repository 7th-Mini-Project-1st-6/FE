"use client";

import Link from "next/link";
import { EmptyState, Icon, Skeleton } from "@/components/ui";
import { formatDuration, parseDate } from "@/lib/date";
import { FULL_REFUND_HOURS } from "@/lib/policy";
import { useReservation } from "../hooks/useReservation";
import { getCancelInfo, reservationTimes } from "../policy";
import type { Reservation } from "../types";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function formatDay(d: Date) {
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

function formatDateTime(d: Date) {
  return `${formatDay(d)} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const linkBase =
  "inline-flex h-12 items-center sm:flex-1 justify-center rounded-lg px-5 text-base font-semibold transition";

/** 취소 안내 한 줄 (운영 정책 7장) */
function cancelNotice(r: Reservation) {
  if (r.status !== "CONFIRMED") return null;
  const info = getCancelInfo(r);
  if (!info.cancellable) return null;
  if (!info.fullRefund) return "시작까지 24시간이 남지 않아 지금 취소하면 환불되지 않아요.";
  const deadline = new Date(reservationTimes(r).startAt.getTime() - FULL_REFUND_HOURS * 3_600_000);
  return `${formatDateTime(deadline)}까지 취소하면 전액 환불돼요.`;
}

/** 예약 완료: 예약 번호와 내용. 새로고침해도 예약 번호로 다시 불러온다 */
export function ReservationComplete({ id }: { id: string }) {
  const { data: r, status } = useReservation(id);

  if (status === "pending") {
    return (
      <div className="space-y-4 py-10">
        <Skeleton className="mx-auto size-14 rounded-full" />
        <Skeleton className="mx-auto h-7 w-48" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <EmptyState
        icon="ticket"
        title="예약을 찾을 수 없어요"
        description="예약 번호를 다시 확인하거나 예약 현황에서 찾아 주세요."
        action={
          <Link
            href="/mypage/reservations"
            className="border-border hover:bg-surface inline-flex h-10 items-center rounded-lg border px-4 text-sm font-semibold"
          >
            예약 현황 보기
          </Link>
        }
      />
    );
  }

  const { startAt, endAt } = reservationTimes(r);
  const hours = (endAt.getTime() - startAt.getTime()) / 3_600_000;
  const confirmed = r.status === "CONFIRMED";
  const notice = cancelNotice(r);

  return (
    <div className="py-6">
      <div className="text-center">
        <span className="bg-accent text-on-accent mx-auto flex size-14 items-center justify-center rounded-full">
          <Icon name="check" size={28} />
        </span>
        <h1 className="mt-4 text-2xl font-bold">{confirmed ? "예약이 확정됐어요" : "예약 내용"}</h1>
        <p className="text-sub mt-1 text-sm">
          예약 번호 <span className="text-text font-semibold tabular-nums">{r.id}</span>
        </p>
      </div>

      <section className="border-border mt-8 rounded-2xl border p-5" aria-label="예약 내용">
        <Link href={`/rooms/${r.room.id}`} className="hover:underline">
          <h2 className="text-lg font-bold">
            {r.room.branchName} {r.room.name}
          </h2>
        </Link>
        <p className="text-sub mt-0.5 text-sm">
          {r.room.address} · {r.room.floor}층
        </p>

        <dl className="mt-4 grid grid-cols-[5rem_1fr] gap-y-2 text-sm">
          <dt className="text-sub">이용 일시</dt>
          <dd>
            {formatDay(parseDate(r.date))} {r.start} ~ {r.end}{" "}
            <span className="text-sub">({formatDuration(hours)})</span>
          </dd>
          <dt className="text-sub">인원</dt>
          <dd>{r.people}명</dd>
          <dt className="text-sub">대여 장비</dt>
          <dd>
            {r.equipments.length
              ? r.equipments.map((e) => `${e.name} ${e.quantity}개`).join(", ")
              : "없음"}
          </dd>
          <dt className="text-sub">결제 금액</dt>
          <dd className="font-semibold tabular-nums">{r.totalPrice.toLocaleString()}원</dd>
        </dl>

        {notice && (
          <p className="bg-surface text-sub mt-4 rounded-lg px-4 py-3 text-xs">{notice}</p>
        )}
      </section>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/mypage/reservations"
          className={`${linkBase} bg-accent text-on-accent hover:opacity-90`}
        >
          예약 현황 보기
        </Link>
        <Link href="/" className={`${linkBase} border-border hover:bg-surface border`}>
          다른 공간 둘러보기
        </Link>
      </div>
    </div>
  );
}
