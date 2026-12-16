"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { EMPTY_FILTERS, parseFilters, toSearchParams } from "../lib/filters";
import type { RoomFilters } from "../types";

/** URL 쿼리를 필터의 단일 출처로 쓴다. 새로고침·공유·뒤로가기에도 필터가 유지된다 */
export function useRoomFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const filters = useMemo(() => parseFilters(new URLSearchParams(queryString)), [queryString]);

  const setFilters = useCallback(
    (patch: Partial<RoomFilters>) => {
      const qs = toSearchParams({ ...filters, ...patch }).toString();
      router.push(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [filters, router],
  );

  /** 검색어는 남기고 필터만 비운다 */
  const resetFilters = useCallback(
    () => setFilters({ ...EMPTY_FILTERS, q: filters.q }),
    [filters.q, setFilters],
  );

  return { filters, setFilters, resetFilters };
}
