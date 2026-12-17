"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateReservation } from "../api/reservations";
import type { Reservation, ReservationUpdateInput } from "../types";
import { RESERVATIONS_QUERY_KEY } from "./useMyReservations";

/**
 * 예약 변경. 끝나면 바꾸기 전 · 후 날짜의 시간표를 다시 불러오고,
 * 성공하면 예약 현황과 예약 한 건 화면도 다시 불러온다.
 */
export function useUpdateReservation(reservation: Reservation) {
  const queryClient = useQueryClient();
  const roomId = reservation.room.id;
  return useMutation({
    mutationFn: (input: ReservationUpdateInput) => updateReservation(reservation.id, input),
    onSettled: (_data, _error, input) => {
      queryClient.invalidateQueries({ queryKey: ["room-availability", roomId, reservation.date] });
      queryClient.invalidateQueries({ queryKey: ["room-availability", roomId, input.date] });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["reservation", updated.id], updated);
      return queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY });
    },
  });
}
