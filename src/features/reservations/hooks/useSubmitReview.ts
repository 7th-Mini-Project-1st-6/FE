"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitReview } from "../api/reservations";
import type { Reservation, ReviewInput } from "../types";
import { RESERVATIONS_QUERY_KEY } from "./useMyReservations";

/** 후기 쓰기. 성공하면 예약 목록과 그 공간의 후기 목록을 다시 불러온다 */
export function useSubmitReview(reservation: Reservation) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReviewInput) => submitReview(reservation.id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["room-reviews", reservation.room.id] }),
      ]),
  });
}
