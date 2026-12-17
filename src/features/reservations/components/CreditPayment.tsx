"use client";

import { useState } from "react";
import { ChargeCreditModal } from "@/features/member/components/ChargeCreditModal";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { formatCredit } from "@/lib/credit";

/** 보유 크레딧으로 이 금액을 낼 수 있는지. 잔액을 아직 모르면 enough 는 false */
export function useCreditCheck(amount: number) {
  const { data: user } = useCurrentUser();
  const balance = user?.creditBalance;
  const known = typeof balance === "number";
  return { balance, known, enough: known && balance >= amount };
}

/** 결제 수단: 크레딧. 보유 크레딧과 결제 후 남는 크레딧, 모자라면 경고 */
export function CreditPayment({ amount }: { amount: number }) {
  const { balance, known, enough } = useCreditCheck(amount);
  const [charging, setCharging] = useState(false);

  return (
    <div>
      <p className="mb-2 text-sm font-semibold">결제 수단</p>
      <div className="border-accent bg-accent-soft rounded-lg border px-4 py-3 text-sm">
        <p className="font-semibold">크레딧</p>
        <dl className="mt-2 space-y-1">
          <div className="flex justify-between">
            <dt className="text-sub">보유 크레딧</dt>
            <dd className="tabular-nums">{known ? formatCredit(balance!) : "확인하는 중…"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sub">결제 후 남는 크레딧</dt>
            <dd className={enough ? "tabular-nums" : "text-danger tabular-nums"}>
              {known ? formatCredit(Math.max(0, balance! - amount)) : "-"}
            </dd>
          </div>
        </dl>
        <p className="text-sub mt-2 text-xs">1크레딧은 1원이에요.</p>
      </div>
      {known && !enough && (
        <p
          role="alert"
          className="text-danger mt-2 flex items-center justify-between gap-3 text-sm"
        >
          <span>크레딧이 부족해요. {formatCredit(amount - balance!)}이 더 필요해요.</span>
          <button
            type="button"
            onClick={() => setCharging(true)}
            className="text-accent shrink-0 font-semibold underline underline-offset-2"
          >
            충전하러 가기
          </button>
        </p>
      )}
      {charging && (
        <ChargeCreditModal initialAmount={amount - balance!} onClose={() => setCharging(false)} />
      )}
    </div>
  );
}
