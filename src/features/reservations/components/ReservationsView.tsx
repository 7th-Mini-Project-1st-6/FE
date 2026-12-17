"use client";

import { formatDateTime } from "@/lib/date";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, EmptyState, Skeleton } from "@/components/ui";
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
import { EditReservationModal } from "./EditReservationModal";
import { PayReservationModal } from "./PayReservationModal";
import { ReservationCard } from "./ReservationCard";
import { ReviewModal } from "./ReviewModal";

const EMPTY: Record<ReservationTab, string> = {
  upcoming: "이용 예정인 예약이 없어요",
  past: "지난 예약이 없어요",
  canceled: "취소한 예약이 없어요",
};

/**
 * 예약 현황: 이용 예정 / 지난 예약 / 취소 탭 (?tab=), 더보기로 다음 페이지
 * 예약 변경은 시작 전 확정 예약만, 결제 금액이 그대로일 때만 된다 (백엔드 규칙과 같음).
 * 결제 대기 예약은 [결제하기]로 크레딧 결제해 확정한다.
 */
export function ReservationsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab: ReservationTab = isReservationTab(tabParam) ? tabParam : "upcoming";
  const { data: user } = useCurrentUser();
  const [canceling, setCanceling] = useState<Reservation | null>(null);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [paying, setPaying] = useState<Reservation | null>(null);
  const [reviewing, setReviewing] = useState<Reservation | null>(null);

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
          {formatDateTime(new Date(user.suspendedUntil!))}까지 신규 예약이 제한돼요. 이미 확정된
          예약은 취소되지 않고 그대로 체크인할 수 있어요.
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
              <p className="text-sub text-xs">
                결제 대기 예약은 [결제하기]로 크레딧을 결제해야 확정돼요. 확정된 예약은 시작 전에
                같은 회의실 안에서 날짜 · 시간 · 인원 · 장비를 바꿀 수 있고, 결제 금액이 달라지면
                취소한 뒤 다시 예약해 주세요.
              </p>
            )}
            {items.map((r) => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onCancel={setCanceling}
                onEdit={setEditing}
                onPay={setPaying}
                onReview={setReviewing}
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
      {paying && (
        <PayReservationModal key={paying.id} reservation={paying} onClose={() => setPaying(null)} />
      )}
      {editing && (
        <EditReservationModal
          key={editing.id}
          reservation={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {reviewing && (
        <ReviewModal
          key={reviewing.id}
          reservation={reviewing}
          onClose={() => setReviewing(null)}
        />
      )}
    </div>
  );
}
