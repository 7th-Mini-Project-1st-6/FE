"use client";

import { useState } from "react";
import { Calendar, Chip, Stepper } from "@/components/ui";
import { addDays, formatLongDate, monthlyEndDate, toDateString } from "@/lib/date";
import type { RoomDetail, RoomFilters } from "../../../types";
import { FormField } from "./FormField";
import { PayFooter } from "./PayFooter";
import type { BookingSummary } from "./types";

const MONTH_OPTIONS = [1, 3, 6, 12];
const BOOKABLE_DAYS = 90;

type Props = {
  room: Pick<RoomDetail, "capacity" | "creditPerMonth">;
  initial: Pick<RoomFilters, "people">;
  onPay: (summary: BookingSummary) => void;
};

/**
 * 월 단위 예약 (입주 회원): 시작일 → 기간 → 인원
 * 이용 기간 동안 운영 시간 내내 그 회의실을 단독으로 쓴다고 가정한다.
 * TODO(백엔드): 기간 중 이미 잡힌 예약과 겹치는지 확인
 */
export function MonthlyBookingForm({ room, initial, onPay }: Props) {
  const today = toDateString(new Date());
  const [startDate, setStartDate] = useState<string | null>(null);
  const [months, setMonths] = useState<number | null>(null);
  const [people, setPeople] = useState(Math.min(initial.people ?? 1, room.capacity));

  const endDate = startDate && months ? monthlyEndDate(startDate, months) : null;
  const ready = !!startDate && !!months && people >= 1;
  const hint = !startDate ? "시작일을 골라 주세요." : !months ? "이용 기간을 골라 주세요." : null;

  return (
    <div>
      <FormField title="시작일" value={startDate ? formatLongDate(startDate) : undefined}>
        <Calendar
          value={startDate}
          min={addDays(today, 1)}
          max={addDays(today, BOOKABLE_DAYS)}
          onChange={setStartDate}
          label="시작일 선택"
        />
      </FormField>

      <FormField
        title="이용 기간"
        value={endDate ? `${months}개월 · ${formatLongDate(endDate)}까지` : undefined}
      >
        <div className="grid grid-cols-4 gap-2">
          {MONTH_OPTIONS.map((m) => (
            <Chip
              key={m}
              selected={months === m}
              onClick={() => setMonths(m)}
              className="justify-center"
            >
              {m}개월
            </Chip>
          ))}
        </div>
      </FormField>

      <FormField title="인원" value={`${people}명`}>
        <div className="flex items-center justify-between">
          <span className="text-sub text-xs">최대 {room.capacity}명</span>
          <Stepper
            value={people}
            onChange={setPeople}
            min={1}
            max={room.capacity}
            unit="명"
            label="인원"
          />
        </div>
      </FormField>

      <PayFooter
        total={ready ? room.creditPerMonth * months! : null}
        disabled={!ready}
        hint={hint}
        onPay={() =>
          ready &&
          onPay({
            type: "monthly",
            startDate: startDate!,
            endDate: endDate!,
            months: months!,
            people,
            totalCredit: room.creditPerMonth * months!,
          })
        }
      />
    </div>
  );
}
