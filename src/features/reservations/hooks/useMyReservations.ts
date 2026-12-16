"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchMyReservations } from "../api/reservations";
import type { ReservationTab } from "../types";

export const RESERVATIONS_QUERY_KEY = ["my-reservations"] as const;

/** 내 예약 목록 (탭별, 더보기로 다음 페이지) */
export function useMyReservations(tab: ReservationTab) {
  return useInfiniteQuery({
    queryKey: [...RESERVATIONS_QUERY_KEY, tab],
    queryFn: ({ pageParam }) => fetchMyReservations(tab, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}
