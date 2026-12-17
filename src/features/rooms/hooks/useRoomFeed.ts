"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchRooms } from "../api/fetchRooms";
import { toSearchParams } from "../lib/filters";
import type { RoomFilters } from "../types";

/** 메인 목록 무한 스크롤 */
export function useRoomFeed(filters: RoomFilters) {
  return useInfiniteQuery({
    queryKey: ["rooms", toSearchParams(filters).toString()],
    queryFn: ({ pageParam }) => fetchRooms(filters, pageParam),
    initialPageParam: { cursor: null as string | null },
    getNextPageParam: (last) => (last.nextCursor ? { cursor: last.nextCursor } : undefined),
  });
}
