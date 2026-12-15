"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, EmptyState, Modal } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { cn } from "@/lib/cn";
import { formatDateLabel, parseFilters } from "../../lib/filters";
import type { RoomDetail } from "../../types";

type BookingType = "hourly" | "monthly";

type Props = {
  room: Pick<RoomDetail, "creditPerHour" | "creditPerMonth">;
  /** card: PC 오른쪽 고정 카드, bar: 모바일 하단 고정 바 */
  variant: "card" | "bar";
};

const MONTHLY_ONLY_PRO = "월 단위 예약은 입주 회원만 이용할 수 있어요.";

/**
 * 예약 영역. 시간 단위 / 월 단위 예약 버튼으로 나뉜다.
 * 일반 회원은 월 단위 예약이 비활성화된다.
 * TODO: 예약 팝업(날짜 · 시간 · 인원 선택, 결제)이 만들어지면 openBooking에서 연다.
 */
export function BookingPanel({ room, variant }: Props) {
  const { data: user } = useCurrentUser();
  const searchParams = useSearchParams();
  const conditions = parseFilters(searchParams);
  const [opened, setOpened] = useState<BookingType | null>(null);
  const monthlyDisabled = user?.grade !== "PRO";

  const conditionLabel = [
    conditions.date &&
      `${formatDateLabel(conditions.date)}${conditions.start ? ` ${conditions.start}~${conditions.end}` : ""}`,
    conditions.people && `${conditions.people}명`,
  ]
    .filter(Boolean)
    .join(" · ");

  const buttons = (
    <>
      <Button size="lg" block onClick={() => setOpened("hourly")}>
        시간 단위 예약하기
      </Button>
      <Button
        size="lg"
        variant="secondary"
        block
        disabled={monthlyDisabled}
        title={monthlyDisabled ? MONTHLY_ONLY_PRO : undefined}
        onClick={() => setOpened("monthly")}
      >
        월 단위 예약하기
      </Button>
    </>
  );

  const modal = opened && (
    <Modal
      open
      onClose={() => setOpened(null)}
      title={opened === "hourly" ? "시간 단위 예약" : "월 단위 예약"}
    >
      <EmptyState
        icon="calendar"
        title="예약 화면은 준비 중이에요"
        description="날짜 · 시간 · 인원 선택과 결제가 여기에 들어갈 예정이에요."
      />
    </Modal>
  );

  if (variant === "bar") {
    return (
      <div className="border-border bg-bg fixed inset-x-0 bottom-0 z-20 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <p className="mb-2 text-sm">
          <strong className="font-bold">{room.creditPerHour.toLocaleString()}</strong> 크레딧
          <span className="text-sub"> / 시간</span>
          <span className="text-sub mx-2">·</span>
          <strong className="font-bold">{room.creditPerMonth.toLocaleString()}</strong> 크레딧
          <span className="text-sub"> / 월</span>
        </p>
        <div className="flex gap-2 [&>button]:h-11 [&>button]:text-sm">{buttons}</div>
        {monthlyDisabled && <p className="text-sub mt-1.5 text-xs">{MONTHLY_ONLY_PRO}</p>}
        {modal}
      </div>
    );
  }

  return (
    <aside className="border-border hidden rounded-2xl border p-5 lg:block" aria-label="예약">
      <dl className="space-y-3">
        <PriceRow
          label="시간 단위"
          value={room.creditPerHour}
          unit="시간"
          dim={user?.grade === "PRO"}
        />
        <PriceRow label="월 단위" value={room.creditPerMonth} unit="월" dim={monthlyDisabled} />
      </dl>

      {conditionLabel && (
        <p className="bg-surface mt-4 rounded-lg px-3 py-2 text-sm">
          <span className="text-sub">선택한 조건 </span>
          {conditionLabel}
        </p>
      )}

      <div className="mt-5 space-y-2">{buttons}</div>
      {monthlyDisabled && <p className="text-sub mt-2 text-xs">{MONTHLY_ONLY_PRO}</p>}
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
