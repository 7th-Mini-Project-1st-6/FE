"use client";

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchRooms } from "../api/fetchRooms";
import { toSearchParams } from "../lib/filters";
import type { RoomFilters } from "../types";

/** 메인 목록 무한 스크롤. 첫 페이지에서 고정된 seed로 다음 페이지 순서를 유지한다 */
export function useRoomFeed(filters: RoomFilters) {
  const [seed] = useState(() => Math.floor(Math.random() * 100000));
  const filterKey = toSearchParams(filters).toString();

  return useInfiniteQuery({
    queryKey: ["rooms", filterKey, seed],
    queryFn: ({ pageParam }) => fetchRooms(filters, { cursor: pageParam, seed }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}