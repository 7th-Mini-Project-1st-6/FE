"use client";

import { formatCredit } from "@/lib/credit";
import { useQuery } from "@tanstack/react-query";
import { Button, EmptyState, Modal, Skeleton } from "@/components/ui";
import { fetchRoomDetail } from "@/features/rooms/api/fetchRoomDetail";
import { BookingForm } from "@/features/rooms/components/detail/booking/BookingForm";
import type { BookingSummary } from "@/features/rooms/components/detail/booking/types";
import { formatDateTime, formatLongDate } from "@/lib/date";
import { CHANGE_MIN_HOURS } from "@/lib/policy";
import { isChangeableTime, refundDeadline } from "../policy";
import { useUpdateReservation } from "../hooks/useUpdateReservation";
import type { Reservation } from "../types";

/** 바꾼 내용이 없는지 (날짜 · 시간 · 인원 · 장비 수량) */
function isSame(r: Reservation, s: BookingSummary) {
  const key = (list: Array<{ id: string; quantity: number }>) =>
    list
      .map((e) => `${e.id}:${e.quantity}`)
      .sort()
      .join(",");
  return (
    r.date === s.date &&
    r.start === s.start &&
    r.end === s.end &&
    r.people === s.people &&
    key(r.equipments) === key(s.equipment)
  );
}

/**
 * 예약 변경 (운영 정책 v2.1, 백엔드 규칙과 같음).
 * 같은 회의실 안에서 날짜 · 시간 · 인원 · 장비를 바꾸고, 확정 예약은 결제 금액이 그대로일 때만 바꿀 수 있다.
 * 지금 예약과 바꿀 예약 모두 시작까지 24시간 이상 남아야 하고, 취소 기준 시각은 바꿔도 그대로다.
 */
export function EditReservationModal({
  reservation: r,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const room = useQuery({
    queryKey: ["room", r.room.id],
    queryFn: () => fetchRoomDetail(r.room.id),
  });
  const update = useUpdateReservation(r);

  function submit(s: BookingSummary) {
    update.mutate(
      {
        date: s.date,
        start: s.start,
        end: s.end,
        people: s.people,
        equipments: s.equipment.map((e) => ({ equipmentId: e.id, quantity: e.quantity })),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Modal open onClose={onClose} title="예약 변경">
      <div className="px-5 pt-4">
        <div className="bg-surface rounded-xl px-4 py-3 text-sm">
          <p className="font-bold">
            {r.room.name} <span className="text-sub font-normal">· {r.room.floor}층</span>
          </p>
          <p className="text-sub mt-1">
            지금 예약: {formatLongDate(r.date)} {r.start} ~ {r.end} · {r.people}명
          </p>
        </div>
        <p className="text-sub mt-3 text-xs leading-5">
          같은 회의실 안에서 날짜 · 시간 · 인원 · 장비를 바꿀 수 있어요. 바꿀 예약도 시작까지{" "}
          {CHANGE_MIN_HOURS}시간 이상 남아야 하고, 결제 금액이 달라지는 변경은 할 수 없어요. 그럴
          때는 취소한 뒤 다시 예약해 주세요.
          {r.status === "CONFIRMED" && (
            <>
              {" "}
              바꿔도 크레딧을 모두 돌려받는 취소 기한은{" "}
              <strong className="text-fg">{formatDateTime(refundDeadline(r))}</strong>까지로
              그대로예요.
            </>
          )}
        </p>
      </div>

      <div className="px-5">
        {room.isPending ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : room.isError || !room.data ? (
          <EmptyState
            icon="search"
            title="공간 정보를 불러오지 못했어요"
            description={room.error?.message ?? "없는 공간이에요."}
          />
        ) : (
          <BookingForm
            room={room.data}
            initial={{
              date: r.date,
              start: r.start,
              end: r.end,
              people: r.people,
              equipments: Object.fromEntries(r.equipments.map((e) => [e.id, e.quantity])),
            }}
            editing={{ reservationId: r.id, date: r.date, start: r.start, end: r.end }}
            onPay={submit}
            renderFooter={({ total, disabled, hint, summary, submit }) => {
              const unchanged = !!summary && isSame(r, summary);
              const priceChanged =
                r.status === "CONFIRMED" && total !== null && total !== r.totalAmount;
              const tooSoon =
                !!summary && !isChangeableTime(new Date(`${summary.date}T${summary.start}:00`));
              const blocked = priceChanged || tooSoon;
              const message = update.isError
                ? update.error.message
                : priceChanged
                  ? "요금이 달라지는 변경은 할 수 없어요. 취소한 뒤 다시 예약해 주세요."
                  : tooSoon
                    ? `바꿀 예약도 시작까지 ${CHANGE_MIN_HOURS}시간 이상 남아야 해요.`
                    : unchanged
                      ? "바뀐 내용이 없어요."
                      : hint;
              return (
                <div className="border-border bg-bg sticky bottom-0 border-t pt-4 pb-4">
                  <dl className="mb-3 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-sub">지금 결제 금액</dt>
                      <dd className="tabular-nums">{formatCredit(r.totalAmount)}</dd>
                    </div>
                    <div className="flex justify-between font-bold">
                      <dt>바꾼 뒤 금액</dt>
                      <dd className={priceChanged ? "text-danger tabular-nums" : "tabular-nums"}>
                        {total === null ? "-" : formatCredit(total)}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    size="lg"
                    block
                    disabled={disabled || blocked || unchanged || update.isPending}
                    onClick={() => {
                      update.reset();
                      submit();
                    }}
                  >
                    {update.isPending ? "바꾸는 중…" : "변경하기"}
                  </Button>
                  {message && (
                    <p
                      role={update.isError || blocked ? "alert" : undefined}
                      className={
                        update.isError || blocked
                          ? "text-danger mt-2 text-center text-xs"
                          : "text-sub mt-2 text-center text-xs"
                      }
                    >
                      {message}
                    </p>
                  )}
                </div>
              );
            }}
          />
        )}
      </div>
    </Modal>
  );
}
