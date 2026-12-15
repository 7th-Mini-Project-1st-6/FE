"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, EmptyState, Modal, Skeleton } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { isSuspended } from "@/features/member/types";
import { cn } from "@/lib/cn";
import { useMyReservations } from "../hooks/useMyReservations";
import {
  isReservationTab,
  RESERVATION_TABS,
  type Reservation,
  type ReservationTab,
} from "../types";
import { CancelReservationModal } from "./CancelReservationModal";
import { ReservationCard } from "./ReservationCard";

const EMPTY: Record<ReservationTab, string> = {
  upcoming: "이용 예정인 예약이 없어요",
  past: "지난 예약이 없어요",
  canceled: "취소한 예약이 없어요",
};

/**
 * 예약 현황: 이용 예정 / 지난 예약 / 취소 탭 (?tab=), 더보기로 다음 페이지
 * 예약 변경은 없고, 바꾸려면 취소 후 다시 예약한다 (운영 정책 6장).
 */
export function ReservationsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab: ReservationTab = isReservationTab(tabParam) ? tabParam : "upcoming";
  const { data: user } = useCurrentUser();
  const [canceling, setCanceling] = useState<Reservation | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const { data, status, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useMyReservations(tab);
  const items = data?.pages.flatMap((p) => p.items) ?? [];

  function selectTab(next: ReservationTab) {
    router.replace(next === "upcoming" ? pathname : `${pathname}?tab=${next}`, { scroll: false });
  }

  return (
    <div>
      {user && isSuspended(user) && (
        <p className="bg-surface text-danger mb-5 rounded-xl px-4 py-3 text-sm">
          {new Date(user.suspendedUntil!).toLocaleDateString("ko-KR")}까지 신규 예약이 제한돼요.
          이미 확정된 예약은 그대로 이용할 수 있어요.
        </p>
      )}

      <div role="tablist" aria-label="예약 목록" className="border-border mb-5 flex border-b">
        {RESERVATION_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => selectTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition",
              tab === t.id
                ? "border-accent text-text"
                : "text-sub hover:text-text border-transparent",
            )}
          >
            {t.label}
            {tab === t.id && data && (
              <span className="text-sub ml-1 font-normal">{data.pages[0].total}</span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {status === "pending" && (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        )}

        {status === "error" && (
          <EmptyState
            icon="refresh"
            title="예약을 불러오지 못했어요"
            description={error.message}
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                다시 시도
              </Button>
            }
          />
        )}

        {status === "success" && items.length === 0 && (
          <EmptyState
            icon="ticket"
            title={EMPTY[tab]}
            action={
              tab === "upcoming" && (
                <Link
                  href="/"
                  className="border-border hover:bg-surface inline-flex h-10 items-center rounded-lg border px-4 text-sm font-semibold"
                >
                  공간 둘러보기
                </Link>
              )
            }
          />
        )}

        {items.length > 0 && (
          <div className="space-y-3">
            {tab === "upcoming" && (
              <p className="text-sub text-xs">예약 시간을 바꾸려면 취소한 뒤 다시 예약해 주세요.</p>
            )}
            {items.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onCancel={setCanceling}
                onReview={() => setReviewing(true)}
              />
            ))}
            {hasNextPage && (
              <Button
                variant="secondary"
                block
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                {isFetchingNextPage ? "불러오는 중…" : "더보기"}
              </Button>
            )}
          </div>
        )}
      </div>

      {canceling && (
        <CancelReservationModal reservation={canceling} onClose={() => setCanceling(null)} />
      )}
      {reviewing && (
        <Modal open onClose={() => setReviewing(false)} title="후기 쓰기">
          <EmptyState
            icon="star"
            title="준비 중이에요"
            description="이용한 공간의 후기를 남길 수 있게 될 예정이에요."
          />
        </Modal>
      )}
    </div>
  );
}
