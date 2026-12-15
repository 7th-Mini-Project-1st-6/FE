"use client";

import { Button, EmptyState, InfiniteScrollTrigger } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { useRoomFeed } from "../hooks/useRoomFeed";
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

/** 메인 회의실 목록: 필터·검색 결과 또는 (아무 조건 없으면) 무작위 목록을 무한 스크롤 */
export function RoomFeed() {
  const { filters, resetFilters } = useRoomFilters();
  const { data: user } = useCurrentUser();
  const { data, status, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useRoomFeed(filters);

  const filtered = hasAnyFilter(filters);
  const total = data?.pages[0]?.total ?? 0;
  const rooms = data?.pages.flatMap((page) => page.items) ?? [];

  // 상세 화면 예약 모달의 초기값으로 넘길 조건
  const detailQuery = toSearchParams({ ...filters, q: "", regions: [], equipment: [] }).toString();

  const heading = filters.q
    ? `'${filters.q}' 검색 결과`
    : filtered
      ? "조건에 맞는 회의실"
      : "지금 예약할 수 있는 회의실";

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
          description="지역을 넓히거나 날짜·인원·장비 조건을 바꿔 보세요."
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
                grade={user?.grade}
                showAvailable={!!filters.date}
              />
            ))}
          </RoomGrid>
          {isFetchingNextPage && (
            <div className="mt-8">
              <SkeletonGrid count={4} />
            </div>
          )}
          <InfiniteScrollTrigger
            onReach={() => fetchNextPage()}
            disabled={!hasNextPage || isFetchingNextPage}
          />
          {!hasNextPage && filtered && (
            <p className="text-sub py-10 text-center text-sm">마지막 회의실까지 모두 봤어요.</p>
          )}
        </>
      )}
    </section>
  );
}
