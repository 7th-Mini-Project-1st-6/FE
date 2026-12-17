"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ME_QUERY_KEY } from "@/features/member/hooks/useCurrentUser";
import { cancelReservation } from "../api/reservations";
import { RESERVATIONS_QUERY_KEY } from "./useMyReservations";

/** 예약 취소. 성공하면 모든 탭 목록과 (돌려받은 크레딧이 반영된) 내 정보를 다시 불러온다 */
export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}
