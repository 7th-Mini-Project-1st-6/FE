"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { isSuspended, NO_SHOW_LIMIT, SUSPEND_DAYS } from "@/features/member/types";
import { cn } from "@/lib/cn";
import { parseFilters } from "../../lib/filters";
import type { RoomDetail } from "../../types";
import { HourlyBookingForm } from "./booking/HourlyBookingForm";
import { MonthlyBookingForm } from "./booking/MonthlyBookingForm";
import { PaymentPendingModal } from "./booking/PaymentPendingModal";
import type { BookingSummary } from "./booking/types";

type BookingType = "hourly" | "monthly";

type Props = {
  room: Pick<RoomDetail, "id" | "capacity" | "creditPerHour" | "creditPerMonth">;
  /** card: PC 오른쪽 고정 카드, bar: 모바일 하단 고정 바 */
  variant: "card" | "bar";
};

const MONTHLY_ONLY_PRO = "월 단위 예약은 입주 회원만 이용할 수 있어요.";
const TITLE: Record<BookingType, string> = { hourly: "시간 단위 예약", monthly: "월 단위 예약" };

/**
 * 예약 영역. 시간 단위 / 월 단위 예약 버튼을 누르면 그 아래에 날짜 · 시간 · 인원 선택이 펼쳐진다.
 * 일반 회원은 월 단위 예약이 비활성화된다. 필수 선택이 끝나면 결제하기가 활성화된다.
 * 노쇼 누적으로 이용 정지된 회원은 정지 기간 동안 신규 예약을 할 수 없다.
 */
export function BookingPanel({ room, variant }: Props) {
  const { data: user } = useCurrentUser();
  const searchParams = useSearchParams();
  const conditions = parseFilters(searchParams);
  const [selectedMode, setMode] = useState<BookingType | null>(null);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const suspended = !!user && isSuspended(user);
  const monthlyDisabled = user?.grade !== "PRO" || suspended;
  // 회원 상태가 바뀌어 더 이상 쓸 수 없는 예약 방식이면 접는다
  const mode = suspended || (selectedMode === "monthly" && monthlyDisabled) ? null : selectedMode;
  const notice = suspended
    ? `노쇼 ${NO_SHOW_LIMIT}회로 ${new Date(user!.suspendedUntil!).toLocaleDateString("ko-KR")}까지 신규 예약이 제한돼요. (${SUSPEND_DAYS}일)`
    : monthlyDisabled
      ? MONTHLY_ONLY_PRO
      : null;

  const form =
    mode === "hourly" ? (
      <HourlyBookingForm room={room} initial={conditions} onPay={setSummary} />
    ) : mode === "monthly" ? (
      <MonthlyBookingForm room={room} initial={conditions} onPay={setSummary} />
    ) : null;

  const modeButtons = (
    <>
      <Button
        size="lg"
        block
        variant={mode === "hourly" || mode === null ? "primary" : "secondary"}
        aria-expanded={mode === "hourly"}
        disabled={suspended}
        onClick={() => setMode(mode === "hourly" ? null : "hourly")}
      >
        시간 단위 예약하기
      </Button>
      <Button
        size="lg"
        variant={mode === "monthly" ? "primary" : "secondary"}
        block
        disabled={monthlyDisabled}
        title={monthlyDisabled ? MONTHLY_ONLY_PRO : undefined}
        aria-expanded={mode === "monthly"}
        onClick={() => setMode(mode === "monthly" ? null : "monthly")}
      >
        월 단위 예약하기
      </Button>
    </>
  );

  const modal = summary && (
    <PaymentPendingModal summary={summary} onClose={() => setSummary(null)} />
  );

  if (variant === "bar") {
    return (
      <div className="border-border bg-bg fixed inset-x-0 bottom-0 z-20 border-t lg:hidden">
        {mode ? (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="flex items-center justify-between px-4 pt-2">
              <h2 className="text-base font-bold">{TITLE[mode]}</h2>
              <IconButton icon="chevronDown" label="예약 접기" onClick={() => setMode(null)} />
            </div>
            <div className="overflow-y-auto px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {form}
            </div>
          </div>
        ) : (
          <div className="px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <p className="mb-2 text-sm">
              <strong className="font-bold">{room.creditPerHour.toLocaleString()}</strong> 크레딧
              <span className="text-sub"> / 시간</span>
              <span className="text-sub mx-2">·</span>
              <strong className="font-bold">{room.creditPerMonth.toLocaleString()}</strong> 크레딧
              <span className="text-sub"> / 월</span>
            </p>
            <div className="flex gap-2 [&>button]:h-11 [&>button]:text-sm">{modeButtons}</div>
            {notice && (
              <p className={cn("mt-1.5 text-xs", suspended ? "text-danger" : "text-sub")}>
                {notice}
              </p>
            )}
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
      <dl className="space-y-3">
        <PriceRow
          label="시간 단위"
          value={room.creditPerHour}
          unit="시간"
          dim={user?.grade === "PRO"}
        />
        <PriceRow label="월 단위" value={room.creditPerMonth} unit="월" dim={monthlyDisabled} />
      </dl>

      <div className="mt-5 space-y-2">{modeButtons}</div>
      {notice && (
        <p className={cn("mt-2 text-xs", suspended ? "text-danger" : "text-sub")}>{notice}</p>
      )}

      {form && <div className="mt-4">{form}</div>}
      {modal}
    </aside>
  );
}

function PriceRow({
  label,
  value,
  unit,
  dim,
}: {
  label: string;
  value: number;
  unit: string;
  dim?: boolean;
}) {
  return (
    <div className={cn("flex items-baseline justify-between", dim && "text-sub")}>
      <dt className="text-sm">{label}</dt>
      <dd>
        <strong className="text-lg font-bold">{value.toLocaleString()}</strong> 크레딧
        <span className="text-sub text-sm"> / {unit}</span>
      </dd>
    </div>
  );
}
