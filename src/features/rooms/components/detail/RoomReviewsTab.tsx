"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Button, EmptyState, Icon, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { fetchRoomReviews } from "../../api/fetchRoomReviews";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex" aria-label={`별점 ${rating}점`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon
          key={i}
          name="star"
          size={14}
          className={cn(i < rating ? "text-accent fill-current" : "text-surface-strong")}
        />
      ))}
    </span>
  );
}

/** 이용 후기 탭: 평균 별점 + 후기 목록 (5개씩 더보기) */
export function RoomReviewsTab({ roomId }: { roomId: string }) {
  const { data, status, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["room-reviews", roomId],
      queryFn: ({ pageParam }) => fetchRoomReviews(roomId, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    });

  if (status === "pending") {
    return (
      <div className="space-y-6 py-8">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <EmptyState
        icon="refresh"
        title="후기를 불러오지 못했어요"
        description={error.message}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            다시 시도
          </Button>
        }
      />
    );
  }

  const first = data.pages[0];
  const reviews = data.pages.flatMap((page) => page.items);

  if (first.total === 0) {
    return <EmptyState icon="star" title="아직 후기가 없어요" />;
  }

  return (
    <div className="py-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="text-3xl font-bold">{first.averageRating.toFixed(1)}</span>
        <div>
          <Stars rating={Math.round(first.averageRating)} />
          <p className="text-sub mt-1 text-sm">후기 {first.total}개</p>
        </div>
      </div>

      <ul className="divide-border divide-y">
        {reviews.map((review) => (
          <li key={review.id} className="py-5">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold">{review.nickname}</span>
              <Stars rating={review.rating} />
              <span className="text-sub ml-auto text-xs">{review.usedAt} 이용</span>
            </div>
            <p className="mt-2 text-sm leading-6">{review.content}</p>
          </li>
        ))}
      </ul>

      {hasNextPage && (
        <Button
          variant="secondary"
          block
          className="mt-4"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "불러오는 중…" : "후기 더보기"}
        </Button>
      )}
    </div>
  );
}
