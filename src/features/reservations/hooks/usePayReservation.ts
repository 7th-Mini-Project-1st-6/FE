"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ME_QUERY_KEY } from "@/features/member/hooks/useCurrentUser";
import { payReservation } from "../api/reservations";
import { RESERVATIONS_QUERY_KEY } from "./useMyReservations";

/**
 * 크레딧 결제. 결제하면 크레딧이 줄고 예약이 확정돼 시간표에서 칸이 막힌다.
 * 성공하든 실패하든 내 정보(잔액) · 예약 현황 · 그 날 시간표를 다시 불러온다
 */
export function usePayReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reservation: { id: string; roomId: string; date: string }) =>
      payReservation(reservation.id),
    onSettled: (_data, _error, r) => {
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["room-availability", r.roomId, r.date] });
    },
    onSuccess: (reservation) =>
      queryClient.setQueryData(["reservation", reservation.id], reservation),
  });
}
