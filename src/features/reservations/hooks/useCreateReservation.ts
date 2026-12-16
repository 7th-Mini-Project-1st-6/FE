"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReservation } from "../api/reservations";
import type { ReservationInput } from "../types";
import { RESERVATIONS_QUERY_KEY } from "./useMyReservations";

/**
 * 예약 등록. 성공하든(칸이 막힘) 실패하든(다른 예약이 들어옴) 그 날 시간표를 다시 불러온다.
 * 성공하면 예약 현황도 다시 불러온다.
 */
export function useCreateReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReservationInput) => createReservation(input),
    onSettled: (_data, _error, input) =>
      queryClient.invalidateQueries({ queryKey: ["room-availability", input.roomId, input.date] }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY }),
  });
}
