"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { isSuspended, NO_SHOW_LIMIT, SUSPEND_HOURS } from "@/features/member/types";
import { formatDateTime } from "@/lib/date";
import { parseFilters } from "../../lib/filters";
import type { RoomDetail } from "../../types";
import { BookingForm } from "./booking/BookingForm";
import { PaymentModal } from "./booking/PaymentModal";
import type { BookingSummary } from "./booking/types";

type Props = {
  room: Pick<RoomDetail, "id" | "type" | "name" | "floor" | "capacity" | "pricePer30min">;
};

/**
 * 예약 영역 (PC: 오른쪽 카드, 모바일: 하단 고정 바). 예약하기를 누르면 그 아래에 날짜 · 시간 · 인원 · 장비 선택이 펼쳐진다.
 * 필수 선택이 끝나면 결제하기가 활성화된다.
 * 노쇼 누적으로 이용 정지된 회원은 정지 기간 동안 신규 예약을 할 수 없다.
 */
export function BookingPanel({ room }: Props) {
  const { data: user } = useCurrentUser();
  const searchParams = useSearchParams();
  const conditions = parseFilters(searchParams);
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const suspended = !!user && isSuspended(user);
  // 회원 상태가 바뀌어 예약할 수 없게 되면 접는다
  const open = expanded && !suspended;
  const notice = suspended
    ? `노쇼 ${NO_SHOW_LIMIT}회로 ${formatDateTime(new Date(user!.suspendedUntil!))}까지 신규 예약이 제한돼요. (${SUSPEND_HOURS}시간)`
    : null;

  const form = open && <BookingForm room={room} initial={conditions} onPay={setSummary} />;
  const price = (
    <>
      <strong className="font-bold">{room.pricePer30min.toLocaleString()}</strong> 크레딧
      <span className="text-sub"> / 30분</span>
    </>
  );
  const bookButton = (
    <Button
      size="lg"
      block
      disabled={suspended}
      aria-expanded={open}
      onClick={() => setExpanded(!open)}
    >
      {open ? "예약 접기" : "예약하기"}
    </Button>
  );
  const noticeText = notice && <p className="text-danger mt-2 text-xs">{notice}</p>;
  const modal = summary && (
    <PaymentModal room={room} summary={summary} onClose={() => setSummary(null)} />
  );

  // 한 인스턴스가 모바일(하단 고정 바)과 PC(오른쪽 카드)를 CSS로 오간다.
  // 그래서 화면 크기가 바뀌어도 고르던 날짜 · 시간 · 장비가 그대로 남는다
  return (
    <aside
      aria-label="예약"
      className={cn(
        "border-border bg-bg fixed inset-x-0 bottom-0 z-20 border-t",
        "lg:static lg:z-auto lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:px-5 lg:pt-5 lg:pb-4",
        open && "max-lg:flex max-lg:max-h-[85dvh] max-lg:flex-col",
      )}
    >
      {open && (
        <div className="flex items-center justify-between px-4 pt-2 lg:hidden">
          <h2 className="text-base font-bold">예약</h2>
          <IconButton icon="chevronDown" label="예약 접기" onClick={() => setExpanded(false)} />
        </div>
      )}
      <div
        className={cn(
          "flex items-center gap-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:block lg:p-0",
          open && "max-lg:hidden",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm lg:text-lg">{price}</p>
          <div className="lg:hidden">{noticeText}</div>
        </div>
        <div className="w-40 lg:mt-4 lg:w-auto max-lg:[&>button]:h-11 max-lg:[&>button]:text-sm">
          {bookButton}
        </div>
      </div>
      <div className="max-lg:hidden">{noticeText}</div>
      {form && (
        <div className="min-h-0 overflow-y-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:mt-4 lg:overflow-visible lg:p-0">
          {form}
        </div>
      )}
      {modal}
    </aside>
  );
}
