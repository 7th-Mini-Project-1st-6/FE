"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Calendar, Stepper } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { formatCredit } from "@/lib/credit";
import { addMinutes, formatDuration, formatLongDate } from "@/lib/date";
import { MAX_BOOKING_HOURS } from "@/lib/policy";
import { fetchRoomAvailability } from "../../../api/fetchRoomAvailability";
import { SLOT_MINUTES, TIME_OPTIONS, type EquipmentId } from "../../../constants";
import { bookableDateRange, MAX_BOOKING_SLOTS } from "../../../lib/filters";
import type { RoomDetail, RoomFilters } from "../../../types";
import { EquipmentPicker, type EquipmentOption } from "./EquipmentPicker";
import { FormField } from "./FormField";
import { PayFooter } from "./PayFooter";
import { TimeSlotPicker } from "./TimeSlotPicker";
import type { BookingSummary } from "./types";

export type BookingFooterProps = {
  /** 필수 선택이 끝났을 때의 결제 금액 */
  total: number | null;
  disabled: boolean;
  hint: string | null;
  /** 지금 고른 내용. 필수 선택 전이면 null */
  summary: BookingSummary | null;
  submit: () => void;
};

type Props = {
  room: Pick<RoomDetail, "id" | "type" | "capacity" | "pricePer30min">;
  /** 메인에서 고른 조건 (날짜 · 시간 · 인원). 예약 변경이면 지금 예약 내용 */
  initial: Pick<RoomFilters, "date" | "start" | "end" | "people"> & {
    equipments?: Partial<Record<EquipmentId, number>>;
  };
  onPay: (summary: BookingSummary) => void;
  /** 예약 변경: 이 예약이 쓰던 칸 · 장비는 빈 것으로 보고, 시간표에 "현재 예약"으로 표시한다 */
  editing?: { reservationId: string; date: string; start: string; end: string };
  /** 하단 버튼 영역을 바꾼다 (기본: 결제 금액 + 결제하기) */
  renderFooter?: (footer: BookingFooterProps) => ReactNode;
};

/**
 * 예약: 날짜 → 시간(30분 칸) → 인원 → 공용 장비(선택) → 결제
 * 정책 v2.1: 오늘부터 14일 뒤까지, 30분 단위. 회의실은 1회 최대 5시간, 1인 좌석은 제한 없음.
 * 요금은 30분당 크레딧 x 칸 수. 장비는 회의실과 같은 시간만큼 수량별로 더한다.
 * Pro 회원은 1인 좌석이 무료다 (회의실 · 장비는 같은 요금). 최종 금액은 서버가 다시 계산한다
 */
export function BookingForm({ room, initial, onPay, editing, renderFooter }: Props) {
  const { min: today, max: maxDate } = bookableDateRange();
  // 메인 필터 값은 parseFilters에서 이미 정책 범위로 걸러져 있다
  const initialDate = initial.date;

  const [date, setDate] = useState<string | null>(initialDate);
  const [startIndex, setStartIndex] = useState<number | null>(() => {
    const i = initialDate && initial.start ? TIME_OPTIONS.indexOf(initial.start) : -1;
    return i >= 0 ? i : null;
  });
  const [endIndex, setEndIndex] = useState<number | null>(() => {
    const i =
      initialDate && initial.start && initial.end ? TIME_OPTIONS.indexOf(initial.end) - 1 : -1;
    return i >= 0 ? i : null;
  });
  const [notice, setNotice] = useState<string | null>(null);
  const { data: user } = useCurrentUser();
  const seat = room.type === "SEAT";
  // 1인 좌석은 운영 시간 안에서 이용 시간 제한이 없다
  const maxSlots = seat ? TIME_OPTIONS.length - 1 : MAX_BOOKING_SLOTS;
  const proFree = seat && user?.grade === "PRO";
  const [quantities, setQuantities] = useState<Partial<Record<EquipmentId, number>>>(
    initial.equipments ?? {},
  );
  const [people, setPeople] = useState(Math.min(initial.people ?? 1, room.capacity));

  const availability = useQuery({
    // 변경 중이면 내 예약을 뺀 시간표라 키를 따로 둔다 (앞부분이 같아 함께 새로고침된다)
    queryKey: ["room-availability", room.id, date, editing?.reservationId ?? null],
    queryFn: () => fetchRoomAvailability(room.id, date!, editing?.reservationId),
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

  const rangeFree = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, k) => from + k).every(isFree);

  // 선택한 구간이 모두 비어 있고 5시간 이하일 때만 유효 (미리 채운 시간이 이미 찬 경우 무시)
  const rangeValid =
    !!slots &&
    startIndex !== null &&
    endIndex !== null &&
    endIndex >= startIndex &&
    endIndex - startIndex + 1 <= maxSlots &&
    rangeFree(startIndex, endIndex);
  const shownStart = rangeValid ? startIndex : null;
  const shownEnd = rangeValid ? endIndex : null;

  function startAt(i: number) {
    setStartIndex(i);
    setEndIndex(i);
  }

  /** 한 칸을 누르면 30분 예약. 이어서 뒤 칸을 누르면 거기까지 늘어난다 */
  function selectSlot(i: number) {
    setNotice(null);
    if (shownStart === null || shownEnd === null || i < shownStart) return startAt(i);
    if (shownEnd > shownStart) {
      // 이미 구간을 골랐으면 같은 칸이 아닌 이상 새로 시작
      return startAt(i);
    }
    if (i === shownStart) {
      setStartIndex(null);
      setEndIndex(null);
      return;
    }
    if (i - shownStart + 1 > maxSlots) {
      setNotice(`회의실은 1회 최대 ${MAX_BOOKING_HOURS}시간까지 예약할 수 있어요.`);
      return;
    }
    if (rangeFree(shownStart, i)) setEndIndex(i);
    else {
      setNotice("중간에 이미 예약된 시간이 있어요.");
      startAt(i);
    }
  }

  const slotCount = rangeValid ? endIndex! - startIndex! + 1 : 0;
  const hours = (slotCount * SLOT_MINUTES) / 60;
  const start = rangeValid ? TIME_OPTIONS[startIndex!] : null;
  const end = rangeValid ? addMinutes(TIME_OPTIONS[endIndex!], SLOT_MINUTES) : null;
  const ready = !!date && rangeValid && people >= 1;

  // 장비는 고른 시간 내내 남아 있어야 빌릴 수 있다 → 칸별 남은 수량의 최솟값
  const equipmentOptions: EquipmentOption[] | null =
    rangeValid && availability.data
      ? availability.data.equipments.map((e) => ({
          id: e.id,
          label: e.name,
          pricePer30min: e.pricePer30min,
          available: Math.min(...e.remaining.slice(startIndex!, endIndex! + 1)),
        }))
      : null;
  const rentals = (equipmentOptions ?? [])
    .map((e) => ({ ...e, quantity: Math.min(quantities[e.id] ?? 0, e.available) }))
    .filter((e) => e.quantity > 0)
    .map((e) => ({
      id: e.id,
      label: e.label,
      quantity: e.quantity,
      price: e.pricePer30min * e.quantity * slotCount,
    }));
  const roomPrice = proFree ? 0 : room.pricePer30min * slotCount;
  const equipmentPrice = rentals.reduce((sum, e) => sum + e.price, 0);
  const totalPrice = roomPrice + equipmentPrice;

  const hint = !date ? "날짜를 골라 주세요." : !rangeValid ? "이용 시간을 골라 주세요." : null;
  const summary: BookingSummary | null = ready
    ? {
        date: date!,
        start: start!,
        end: end!,
        hours,
        people,
        equipment: rentals,
        roomPrice,
        equipmentPrice,
        totalPrice,
      }
    : null;

  /** 화면을 오래 열어 둔 사이 시작 시각이 지났을 수 있어 결제 직전에 다시 확인한다 */
  function pay() {
    if (!ready) return;
    const current = new Date();
    const { min: todayNow } = bookableDateRange(current);
    const nowTime = `${String(current.getHours()).padStart(2, "0")}:${String(current.getMinutes()).padStart(2, "0")}`;
    if (date! < todayNow || (date === todayNow && start! < nowTime)) {
      setStartIndex(null);
      setEndIndex(null);
      if (date! < todayNow) setDate(null);
      setNotice("고른 시간이 이미 지났어요. 다시 골라 주세요.");
      return;
    }
    onPay(summary!);
  }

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
            setNotice(null);
          }}
        />
      </FormField>

      <FormField
        title="시간"
        value={start && end ? `${start} ~ ${end} (${formatDuration(hours)})` : undefined}
      >
        <TimeSlotPicker
          slots={slots}
          loading={!!date && availability.isPending}
          error={availability.isError ? availability.error.message : null}
          disabledBefore={disabledBefore}
          startIndex={shownStart}
          endIndex={shownEnd}
          current={
            editing && editing.date === date
              ? {
                  start: TIME_OPTIONS.indexOf(editing.start),
                  end: TIME_OPTIONS.indexOf(editing.end) - 1,
                }
              : null
          }
          maxHours={seat ? null : MAX_BOOKING_HOURS}
          onSelect={selectSlot}
        />
        {proFree && <p className="text-accent mt-2 text-xs">Pro 기간이라 1인 좌석은 무료예요.</p>}
        {notice && <p className="text-danger mt-2 text-xs">{notice}</p>}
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

      {/* 공용 장비는 회의실 예약과 함께만 빌린다 (1인 좌석은 없음) */}
      {!seat && (
        <FormField
          title="공용 장비 대여 (선택)"
          value={rentals.length ? formatCredit(equipmentPrice) : undefined}
        >
          <EquipmentPicker
            options={equipmentOptions}
            quantities={quantities}
            onChange={(id, q) => setQuantities((prev) => ({ ...prev, [id]: q }))}
          />
        </FormField>
      )}

      {renderFooter ? (
        renderFooter({
          total: ready ? totalPrice : null,
          disabled: !ready,
          hint,
          summary,
          submit: pay,
        })
      ) : (
        <PayFooter total={ready ? totalPrice : null} disabled={!ready} hint={hint} onPay={pay} />
      )}
    </div>
  );
}
