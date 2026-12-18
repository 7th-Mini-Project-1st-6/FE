"use client";

import { Button, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CREDIT_TYPE_LABEL, formatCredit, isCreditIn } from "@/lib/credit";
import { formatDateTime } from "@/lib/date";
import { useCreditTransactions } from "../hooks/useCredits";

/** 최근 크레딧 내역 (충전 · 결제 · 환불 · Pro 신청) */
export function CreditHistory() {
  const { data, status, error, refetch } = useCreditTransactions(10);

  if (status === "pending") return <Skeleton className="h-24 rounded-xl" />;
  if (status === "error") {
    return (
      <div className="text-sm">
        <p className="text-danger">{error.message}</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }
  if (!data.content.length) return <p className="text-sub text-sm">아직 크레딧 내역이 없어요.</p>;

  return (
    <ul className="divide-border divide-y text-sm">
      {data.content.map((t) => (
        <li key={t.id} className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate">
              {CREDIT_TYPE_LABEL[t.transactionType]}
              {t.reservationId && (
                <span className="text-sub ml-1.5 text-xs">{t.reservationId}</span>
              )}
            </p>
            <p className="text-sub mt-0.5 text-xs">{formatDateTime(new Date(t.createdAt))}</p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className={cn("font-semibold", isCreditIn(t.transactionType) && "text-accent")}>
              {isCreditIn(t.transactionType) ? "+" : "−"}
              {formatCredit(t.amount)}
            </p>
            <p className="text-sub text-xs">잔액 {t.balanceAfter.toLocaleString()}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
