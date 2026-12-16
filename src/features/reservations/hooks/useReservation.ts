"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchReservation } from "../api/reservations";

/** 예약 한 건 (예약 완료 화면) */
export function useReservation(id: string) {
  return useQuery({
    queryKey: ["reservation", id],
    queryFn: () => fetchReservation(id),
    retry: false,
  });
}
