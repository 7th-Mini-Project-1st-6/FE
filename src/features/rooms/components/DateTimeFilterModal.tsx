"use client";

import { useState } from "react";
import { Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { TIME_OPTIONS } from "../constants";
import { todayString } from "../lib/filters";
import { FilterModalFooter } from "./FilterModalFooter";

type Value = { date: string | null; start: string | null; end: string | null };

type Props = {
  initial: Value;
  onApply: (value: Value) => void;
  onClose: () => void;
};

const selectClass =
  "h-11 w-full rounded-lg border border-border bg-bg px-3 text-sm outline-none focus:border-accent disabled:opacity-40";

/** 날짜 + (선택) 이용 시간. 시간을 비우면 그날 1시간 이상 비어 있는 회의실을 보여준다 */
export function DateTimeFilterModal({ initial, onApply, onClose }: Props) {
  const [date, setDate] = useState(initial.date ?? "");
  const [start, setStart] = useState(initial.start ?? "");
  const [end, setEnd] = useState(initial.end ?? "");

  const endOptions = TIME_OPTIONS.filter((t) => !start || t > start);
  const timeIncomplete = Boolean(start) !== Boolean(end);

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
          applyDisabled={timeIncomplete}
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
            min={todayString()}
            onChange={(e) => setDate(e.target.value)}
            className={selectClass}
          />
        </label>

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
                if (end && e.target.value >= end) setEnd("");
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
                : "시간을 비워 두면 그날 1시간 이상 비어 있는 회의실을 보여드려요."}
          </p>
        </fieldset>
      </div>
    </Modal>
  );
}
