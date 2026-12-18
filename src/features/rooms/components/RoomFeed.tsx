"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { fetchRooms } from "../api/fetchRooms";
import { PAGE_SIZE } from "../constants";
import { useRoomFilters } from "../hooks/useRoomFilters";
import { hasAnyFilter, toSearchParams } from "../lib/filters";
import { RoomCard } from "./RoomCard";
import { RoomCardSkeleton } from "./RoomCardSkeleton";
import { RoomGrid } from "./RoomGrid";

function SkeletonGrid({ count }: { count: number }) {
  return (
    <RoomGrid>
      {Array.from({ length: count }, (_, i) => (
        <RoomCardSkeleton key={i} />
      ))}
    </RoomGrid>
  );
}

/** 메인 회의실 목록: 필터·검색 결과 또는 전체 목록을 페이지 단위로 조회 */
export function RoomFeed() {
  const { filters, resetFilters } = useRoomFilters();
  const [page, setPage] = useState(1);
  const [seed] = useState(() => Math.floor(Math.random() * 100000));

  const filterKey = toSearchParams(filters).toString();
  const filtered = hasAnyFilter(filters);

  useEffect(() => {
    setPage(1);
  }, [filterKey]);

  const { data, status, error, refetch, isFetching } = useQuery({
    queryKey: ["rooms", "paged", filterKey, page, seed],
    queryFn: () => fetchRooms(filters, { page, pageSize: PAGE_SIZE, seed }),
    placeholderData: (prev) => prev,
  });

  const rooms = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? page;

  const detailQuery = toSearchParams({ ...filters, q: "", regions: [] }).toString();

  const heading = filters.q
    ? `'${filters.q}' 검색 결과`
    : filtered
      ? "조건에 맞는 회의실"
      : "지금 예약할 수 있는 회의실";

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <section aria-labelledby="room-feed-heading">
      <div className="mb-5 flex items-baseline gap-2">
        <h1 id="room-feed-heading" className="text-xl font-bold">
          {heading}
        </h1>
        {status === "success" && filtered && <span className="text-sub text-sm">{total}개</span>}
      </div>

      {status === "pending" && <SkeletonGrid count={8} />}

      {status === "error" && (
        <EmptyState
          icon="refresh"
          title="목록을 불러오지 못했어요"
          description={error.message}
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              다시 시도
            </Button>
          }
        />
      )}

      {status === "success" && rooms.length === 0 && (
        <EmptyState
          title="조건에 맞는 회의실이 없어요"
          description="지역을 넓히거나 날짜·인원 조건을 바꿔 보세요."
          action={
            filtered && (
              <Button variant="secondary" onClick={resetFilters}>
                필터 초기화
              </Button>
            )
          }
        />
      )}

      {rooms.length > 0 && (
        <>
          <RoomGrid>
            {rooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                query={detailQuery}
                showAvailable={!!filters.date}
              />
            ))}
          </RoomGrid>

          <nav
            aria-label="회의실 목록 페이지 이동"
            className="mt-10 flex items-center justify-center gap-4"
          >
            <Button
              variant="secondary"
              disabled={currentPage <= 1 || isFetching}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              이전
            </Button>

            <span className="text-sub text-sm font-medium">
              {currentPage} / {totalPages} 페이지
            </span>

            <Button
              variant="secondary"
              disabled={currentPage >= totalPages || isFetching}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              다음
            </Button>
          </nav>
        </>
      )}
    </section>
  );
}