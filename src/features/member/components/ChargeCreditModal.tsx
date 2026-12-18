"use client";

import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  CHARGE_PRESETS,
  CREDIT_MAX_BALANCE,
  chargeableAmount,
  formatCredit,
  validateCharge,
} from "@/lib/credit";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useChargeCredit, useCreditBalance } from "../hooks/useCredits";

type Props = {
  onClose: () => void;
  /** 처음에 넣어 둘 금액 (결제하다 모자란 만큼 등) */
  initialAmount?: number;
};

/**
 * 크레딧 충전 (운영 정책 v2.1). 충전 뒤 잔액은 최대 100,000크레딧.
 * 목업이라 실제 결제 없이 바로 더해진다.
 */
export function ChargeCreditModal({ onClose, initialAmount }: Props) {
  const { data: user } = useCurrentUser();
  // 잔액 · 충전 가능 금액은 GET /api/credits/balance 를 먼저 쓰고, 오기 전에는 내 정보 값으로 계산한다
  const { data: wallet } = useCreditBalance();
  const balance = wallet?.creditBalance ?? user?.creditBalance ?? 0;
  const room = wallet?.chargeableAmount ?? chargeableAmount(balance);
  const [amount, setAmount] = useState(() =>
    initialAmount ? Math.min(Math.ceil(initialAmount / 1000) * 1000, room) : 0,
  );
  const charge = useChargeCredit();
  const error = amount > 0 ? validateCharge(amount, balance) : null;

  return (
    <Modal
      open
      onClose={onClose}
      title="크레딧 충전"
      footer={
        <Button
          size="lg"
          block
          disabled={amount <= 0 || !!error || charge.isPending}
          onClick={() => charge.mutate(amount, { onSuccess: onClose })}
        >
          {charge.isPending
            ? "충전하는 중…"
            : amount > 0
              ? `${formatCredit(amount)} 충전하기`
              : "충전하기"}
        </Button>
      }
    >
      <div className="space-y-5 px-5 py-5">
        <dl className="bg-surface space-y-1.5 rounded-xl px-4 py-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-sub">보유 크레딧</dt>
            <dd className="tabular-nums">{formatCredit(balance)}</dd>
          </div>
          <div className="flex justify-between font-semibold">
            <dt>충전 뒤 잔액</dt>
            <dd className={cn("tabular-nums", error && "text-danger")}>
              {formatCredit(balance + amount)}
            </dd>
          </div>
        </dl>

        <div>
          <p className="mb-2 text-sm font-semibold">충전할 크레딧</p>
          <div className="grid grid-cols-3 gap-2">
            {CHARGE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={preset > room}
                onClick={() => setAmount(preset)}
                className={cn(
                  "h-10 rounded-lg border text-sm font-medium transition disabled:opacity-40",
                  amount === preset
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border hover:bg-surface",
                )}
              >
                +{preset.toLocaleString()}
              </button>
            ))}
          </div>
          <label className="border-border mt-2 flex h-11 items-center gap-2 rounded-lg border px-3 text-sm">
            <span className="sr-only">직접 입력</span>
            <input
              inputMode="numeric"
              value={amount ? amount.toLocaleString() : ""}
              placeholder="직접 입력"
              onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "").slice(0, 7)))}
              className="min-w-0 flex-1 bg-transparent tabular-nums outline-none"
            />
            <span className="text-sub">크레딧</span>
          </label>
          <p className={cn("mt-2 text-xs", error ? "text-danger" : "text-sub")}>
            {error ??
              `충전 뒤 잔액은 최대 ${formatCredit(CREDIT_MAX_BALANCE)}이에요. 지금은 ${formatCredit(room)}까지 충전할 수 있어요.`}
          </p>
        </div>

        <p className="text-sub text-xs leading-5">
          1크레딧은 1원이에요. 지금은 시험용이라 실제 결제 없이 바로 충전돼요.
        </p>
        {charge.isError && <p className="text-danger text-sm">{charge.error.message}</p>}
      </div>
    </Modal>
  );
}
