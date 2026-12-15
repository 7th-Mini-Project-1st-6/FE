"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { isSuspended, NO_SHOW_LIMIT, SUSPEND_DAYS } from "@/features/member/types";
import { parseFilters } from "../../lib/filters";
import type { RoomDetail } from "../../types";
import { BookingForm } from "./booking/BookingForm";
import { PaymentPendingModal } from "./booking/PaymentPendingModal";
import type { BookingSummary } from "./booking/types";

type Props = {
  room: Pick<RoomDetail, "id" | "capacity" | "pricePerHour">;
  /** card: PC 오른쪽 고정 카드, bar: 모바일 하단 고정 바 */
  variant: "card" | "bar";
};

/**
 * 예약 영역. 예약하기를 누르면 그 아래에 날짜 · 시간 · 인원 · 장비 선택이 펼쳐진다.
 * 필수 선택이 끝나면 결제하기가 활성화된다.
 * 노쇼 누적으로 이용 정지된 회원은 정지 기간 동안 신규 예약을 할 수 없다.
 */
export function BookingPanel({ room, variant }: Props) {
  const { data: user } = useCurrentUser();
  const searchParams = useSearchParams();
  const conditions = parseFilters(searchParams);
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const suspended = !!user && isSuspended(user);
  // 회원 상태가 바뀌어 예약할 수 없게 되면 접는다
  const open = expanded && !suspended;
  const notice = suspended
    ? `노쇼 ${NO_SHOW_LIMIT}회로 ${new Date(user!.suspendedUntil!).toLocaleDateString("ko-KR")}까지 신규 예약이 제한돼요. (${SUSPEND_DAYS}일)`
    : null;

  const form = open && <BookingForm room={room} initial={conditions} onPay={setSummary} />;
  const price = (
    <>
      <strong className="font-bold">{room.pricePerHour.toLocaleString()}</strong>원
      <span className="text-sub"> / 시간</span>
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
    <PaymentPendingModal summary={summary} onClose={() => setSummary(null)} />
  );

  if (variant === "bar") {
    return (
      <div className="border-border bg-bg fixed inset-x-0 bottom-0 z-20 border-t lg:hidden">
        {open ? (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center justify-between px-4 pt-2">
              <h2 className="text-base font-bold">예약</h2>
              <IconButton icon="chevronDown" label="예약 접기" onClick={() => setExpanded(false)} />
            </div>
            <div className="overflow-y-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {form}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 flex-1">
              <p className="text-sm">{price}</p>
              {noticeText}
            </div>
            <div className="w-40 [&>button]:h-11 [&>button]:text-sm">{bookButton}</div>
          </div>
        )}
        {modal}
      </div>
    );
  }

  return (
    <aside
      className="border-border hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border px-5 pt-5 pb-4 lg:block"
      aria-label="예약"
    >
      <p className="text-lg">{price}</p>
      <div className="mt-4">{bookButton}</div>
      {noticeText}
      {form && <div className="mt-4">{form}</div>}
      {modal}
    </aside>
  );
}
