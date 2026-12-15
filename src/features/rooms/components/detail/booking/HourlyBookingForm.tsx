"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Calendar, Stepper } from "@/components/ui";
import { addDays, addMinutes, formatLongDate, toDateString } from "@/lib/date";
import { fetchRoomAvailability } from "../../../api/fetchRoomAvailability";
import { SLOT_MINUTES, TIME_OPTIONS } from "../../../constants";
import type { RoomDetail, RoomFilters } from "../../../types";
import { FormField } from "./FormField";
import { PayFooter } from "./PayFooter";
import { TimeSlotPicker } from "./TimeSlotPicker";
import type { BookingSummary } from "./types";

const MIN_SLOTS = 2; // 최소 1시간
const BOOKABLE_DAYS = 60;

type Props = {
  room: Pick<RoomDetail, "id" | "capacity" | "creditPerHour">;
  /** 메인에서 고른 조건 (날짜 · 시간 · 인원) */
  initial: Pick<RoomFilters, "date" | "start" | "end" | "people">;
  onPay: (summary: BookingSummary) => void;
};

/** 시간 단위 예약: 날짜 → 시간(30분 칸) → 인원 */
export function HourlyBookingForm({ room, initial, onPay }: Props) {
  const today = toDateString(new Date());
  const maxDate = addDays(today, BOOKABLE_DAYS);
  const initialDate =
    initial.date && initial.date >= today && initial.date <= maxDate ? initial.date : null;

  const [date, setDate] = useState<string | null>(initialDate);
  const [startIndex, setStartIndex] = useState<number | null>(() => {
    const i = initialDate && initial.start ? TIME_OPTIONS.indexOf(initial.start) : -1;
    return i >= 0 ? i : null;
  });
  const [endIndex, setEndIndex] = useState<number | null>(() => {
    const i = initialDate && initial.end ? TIME_OPTIONS.indexOf(initial.end) - 1 : -1;
    return i >= 0 ? i : null;
  });
  const [people, setPeople] = useState(Math.min(initial.people ?? 1, room.capacity));

  const availability = useQuery({
    queryKey: ["room-availability", room.id, date],
    queryFn: () => fetchRoomAvailability(room.id, date!),
    enabled: !!date,
  });
  const slots = availability.data?.slots;

  // 오늘이면 지금 시각 이후 칸만 고를 수 있다
  const now = new Date();
  const disabledBefore =
    date === today
      ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      : null;

  const isFree = (i: number) =>
    !!slots?.[i]?.available && (disabledBefore === null || slots[i].start >= disabledBefore);

  // 선택한 구간이 모두 비어 있을 때만 유효 (미리 채운 조건이 이미 찬 경우 무시)
  const rangeValid =
    startIndex !== null &&
    endIndex !== null &&
    endIndex - startIndex + 1 >= MIN_SLOTS &&
    Array.from({ length: endIndex - startIndex + 1 }, (_, k) => startIndex + k).every(isFree);
  const shownStart = slots && startIndex !== null && isFree(startIndex) ? startIndex : null;
  const shownEnd = shownStart !== null && rangeValid ? endIndex : null;

  function selectSlot(i: number) {
    if (shownStart === null || shownEnd !== null || i < shownStart) {
      setStartIndex(i);
      setEndIndex(null);
      return;
    }
    if (i === shownStart) {
      setStartIndex(null);
      return;
    }
    const between = Array.from({ length: i - shownStart + 1 }, (_, k) => shownStart + k);
    if (between.every(isFree)) setEndIndex(i);
    else {
      setStartIndex(i);
      setEndIndex(null);
    }
  }

  const slotCount = rangeValid ? endIndex! - startIndex! + 1 : 0;
  const hours = (slotCount * SLOT_MINUTES) / 60;
  const start = rangeValid ? TIME_OPTIONS[startIndex!] : null;
  const end = rangeValid ? addMinutes(TIME_OPTIONS[endIndex!], SLOT_MINUTES) : null;
  const ready = !!date && rangeValid && people >= 1;

  const hint = !date
    ? "날짜를 골라 주세요."
    : !rangeValid
      ? shownStart !== null
        ? "끝나는 시간 칸을 눌러 주세요. (최소 1시간)"
        : "이용 시간을 골라 주세요."
      : null;

  return (
    <div>
      <FormField title="날짜" value={date ? formatLongDate(date) : undefined}>
        <Calendar
          value={date}
          min={today}
          max={maxDate}
          onChange={(d) => {
            setDate(d);
            setStartIndex(null);
            setEndIndex(null);
          }}
        />
      </FormField>

      <FormField title="시간" value={start && end ? `${start} ~ ${end} (${hours}시간)` : undefined}>
        <TimeSlotPicker
          slots={slots}
          loading={!!date && availability.isPending}
          error={availability.isError ? availability.error.message : null}
          disabledBefore={disabledBefore}
          startIndex={shownStart}
          endIndex={shownEnd}
          onSelect={selectSlot}
        />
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
        total={ready ? room.creditPerHour * hours : null}
        disabled={!ready}
        hint={hint}
        onPay={() =>
          ready &&
          onPay({
            type: "hourly",
            date: date!,
            start: start!,
            end: end!,
            hours,
            people,
            totalCredit: room.creditPerHour * hours,
          })
        }
      />
    </div>
  );
}
