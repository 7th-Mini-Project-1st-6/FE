"use client";

import { useState } from "react";
import { Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { TIME_OPTIONS } from "../constants";
import { MAX_BOOKING_HOURS } from "@/lib/policy";
import { bookableDateRange, MAX_BOOKING_SLOTS } from "../lib/filters";
import { FilterModalFooter } from "./FilterModalFooter";

type Value = { date: string | null; start: string | null; end: string | null };

type Props = {
  initial: Value;
  onApply: (value: Value) => void;
  onClose: () => void;
};

const selectClass =
  "h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm outline-none focus:border-accent disabled:opacity-40";

/**
 * 날짜 + (선택) 이용 시간. 시간을 비우면 그날 예약 가능한 시간이 있는 회의실을 보여준다.
 * 정책: 오늘부터 14일 뒤까지, 30분 단위, 최대 5시간
 */
export function DateTimeFilterModal({ initial, onApply, onClose }: Props) {
  const [date, setDate] = useState(initial.date ?? "");
  const [start, setStart] = useState(initial.start ?? "");
  const [end, setEnd] = useState(initial.end ?? "");

  const range = bookableDateRange();
  const startIdx = TIME_OPTIONS.indexOf(start);
  const endOptions = TIME_OPTIONS.filter(
    (t, i) => !start || (t > start && i - startIdx <= MAX_BOOKING_SLOTS),
  );
  const timeIncomplete = Boolean(start) !== Boolean(end);
  // 날짜 입력칸에 직접 타이핑하면 min · max를 벗어날 수 있다
  const dateOutOfRange = !!date && (date < range.min || date > range.max);

  return (
    <Modal
      open
      onClose={onClose}
      title="날짜 · 시간"
      footer={
        <FilterModalFooter
          onReset={() => {
            setDate("");
            setStart("");
            setEnd("");
          }}
          applyDisabled={timeIncomplete || dateOutOfRange}
          onApply={() =>
            onApply({
              date: date || null,
              start: date && start && end ? start : null,
              end: date && start && end ? end : null,
            })
          }
        />
      }
    >
      <div className="space-y-6 px-5 py-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">이용 날짜</span>
          <input
            type="date"
            value={date}
            min={range.min}
            max={range.max}
            onChange={(e) => setDate(e.target.value)}
            className={selectClass}
          />
        </label>

        {dateOutOfRange && (
          <p className="text-danger -mt-4 text-xs">
            오늘부터 {range.max.slice(5).replace("-", "/")}까지만 예약할 수 있어요.
          </p>
        )}

        <fieldset disabled={!date}>
          <legend className="mb-2 text-sm font-semibold">
            이용 시간 <span className="text-sub font-normal">(선택)</span>
          </legend>
          <div className="flex items-center gap-2">
            <select
              aria-label="시작 시간"
              value={start}
              onChange={(e) => {
                setStart(e.target.value);
                const s = TIME_OPTIONS.indexOf(e.target.value);
                const en = TIME_OPTIONS.indexOf(end);
                if (end && (en <= s || en - s > MAX_BOOKING_SLOTS)) setEnd("");
              }}
              className={selectClass}
            >
              <option value="">시작</option>
              {TIME_OPTIONS.slice(0, -1).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <span className="text-sub">~</span>
            <select
              aria-label="종료 시간"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className={selectClass}
            >
              <option value="">종료</option>
              {endOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <p className={cn("mt-2 text-xs", timeIncomplete ? "text-danger" : "text-sub")}>
            {!date
              ? "날짜를 먼저 골라 주세요."
              : timeIncomplete
                ? "시작과 종료 시간을 모두 골라 주세요."
                : `회의실은 최대 ${MAX_BOOKING_HOURS}시간까지 예약할 수 있어요 (1인 좌석은 제한 없음). 비워 두면 그날 예약 가능한 시간이 있는 회의실을 보여드려요.`}
          </p>
        </fieldset>
      </div>
    </Modal>
  );
}
