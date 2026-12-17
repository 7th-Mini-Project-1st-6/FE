"use client";

import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { MAX_BOOKING_HOURS } from "@/lib/policy";
import type { RoomAvailability } from "../../../types";

type Props = {
  slots: RoomAvailability["slots"] | undefined;
  loading: boolean;
  error: string | null;
  /** 지금 이전 칸은 막는다 (오늘 날짜일 때) */
  disabledBefore: string | null;
  startIndex: number | null;
  endIndex: number | null;
  /** 예약 변경: 지금 예약이 쓰는 칸 (점선 테두리로 표시) */
  current?: { start: number; end: number } | null;
  onSelect: (index: number) => void;
};

/**
 * 30분 칸 시간표. 한 칸을 누르면 30분, 이어서 뒤 칸을 누르면 거기까지(포함) 고른다.
 * 예약된 칸과 지난 시간은 누를 수 없다.
 */
export function TimeSlotPicker({
  slots,
  loading,
  error,
  disabledBefore,
  startIndex,
  endIndex,
  current,
  onSelect,
}: Props) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} className="h-9 rounded-lg" />
        ))}
      </div>
    );
  }
  if (error) return <p className="text-danger text-sm">{error}</p>;
  if (!slots) return <p className="text-sub text-sm">날짜를 먼저 골라 주세요.</p>;

  return (
    <div>
      <div className="grid grid-cols-4 gap-1.5">
        {slots.map((slot, i) => {
          const past = disabledBefore !== null && slot.start < disabledBefore;
          const disabled = !slot.available || past;
          const inRange = startIndex !== null && i >= startIndex && i <= (endIndex ?? startIndex);
          const isCurrent = !!current && i >= current.start && i <= current.end;
          return (
            <button
              key={slot.start}
              type="button"
              disabled={disabled}
              aria-pressed={inRange}
              onClick={() => onSelect(i)}
              className={cn(
                "h-9 rounded-lg text-xs font-medium tabular-nums transition",
                inRange
                  ? "bg-accent text-on-accent"
                  : disabled
                    ? "bg-surface text-sub cursor-not-allowed line-through opacity-50"
                    : isCurrent
                      ? "border-accent text-accent hover:bg-accent-soft border border-dashed"
                      : "border-border hover:border-accent border",
              )}
            >
              {slot.start}
            </button>
          );
        })}
      </div>
      {current && <p className="text-accent mt-2 text-xs">점선 칸은 지금 예약한 시간이에요.</p>}
      <p className="text-sub mt-2 text-xs">
        한 칸은 30분이에요. 시작 칸을 누르고, 더 쓰려면 끝 칸을 눌러 주세요. (최대{" "}
        {MAX_BOOKING_HOURS}시간)
      </p>
    </div>
  );
}
