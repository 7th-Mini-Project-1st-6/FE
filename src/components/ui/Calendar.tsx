"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { parseDate, toDateString } from "@/lib/date";
import { IconButton } from "./IconButton";

type CalendarProps = {
  /** 선택된 날짜 YYYY-MM-DD */
  value: string | null;
  onChange: (date: string) => void;
  /** 고를 수 있는 첫날 (포함) */
  min?: string;
  /** 고를 수 있는 마지막 날 (포함) */
  max?: string;
  label?: string;
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 한 달 달력. 범위 밖 날짜는 고를 수 없다 */
export function Calendar({ value, onChange, min, max, label = "날짜 선택" }: CalendarProps) {
  const base = parseDate(value ?? min ?? toDateString(new Date()));
  const [view, setView] = useState({ year: base.getFullYear(), month: base.getMonth() });

  const firstWeekday = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const monthStart = toDateString(new Date(view.year, view.month, 1));
  const monthEnd = toDateString(new Date(view.year, view.month, daysInMonth));
  const canPrev = !min || monthStart > min;
  const canNext = !max || monthEnd < max;
  const today = toDateString(new Date());

  function move(delta: number) {
    const d = new Date(view.year, view.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  }

  return (
    <div role="group" aria-label={label}>
      <div className="mb-2 flex items-center justify-between">
        <IconButton
          icon="chevronRight"
          label="이전 달"
          className="size-8 rotate-180 disabled:opacity-30"
          disabled={!canPrev}
          onClick={() => move(-1)}
        />
        <span className="text-sm font-bold" aria-live="polite">
          {view.year}년 {view.month + 1}월
        </span>
        <IconButton
          icon="chevronRight"
          label="다음 달"
          className="size-8 disabled:opacity-30"
          disabled={!canNext}
          onClick={() => move(1)}
        />
      </div>

      <div className="grid grid-cols-7 text-center text-xs">
        {WEEKDAYS.map((w, i) => (
          <span key={w} className={cn("py-1.5", i === 0 ? "text-danger" : "text-sub")}>
            {w}
          </span>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = toDateString(new Date(view.year, view.month, i + 1));
          const disabled = (min && date < min) || (max && date > max);
          const selected = date === value;
          return (
            <button
              key={date}
              type="button"
              disabled={!!disabled}
              aria-pressed={selected}
              aria-label={`${view.month + 1}월 ${i + 1}일`}
              onClick={() => onChange(date)}
              className={cn(
                "mx-auto my-0.5 flex size-9 items-center justify-center rounded-full text-sm transition",
                selected
                  ? "bg-accent text-on-accent font-bold"
                  : "hover:bg-surface disabled:text-sub disabled:opacity-40 disabled:hover:bg-transparent",
                !selected && date === today && "ring-border ring-1",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
