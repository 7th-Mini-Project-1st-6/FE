"use client";

import { useState } from "react";
import { Button, Modal } from "@/components/ui";
import { formatCredit } from "@/lib/credit";
import { formatDateTime } from "@/lib/date";
import { PRO_DAYS, PRO_FEE } from "@/lib/policy";
import { useStartPro } from "../hooks/useCredits";
import type { CurrentUser } from "../types";
import { ChargeCreditModal } from "./ChargeCreditModal";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Pro 가 끝나기까지 남은 날 (오늘 포함, 올림). proExpiresAt 은 "YYYY-MM-DDTHH:mm:ss" (KST) */
export function proDaysLeft(proExpiresAt: string, now = new Date()) {
  return Math.max(0, Math.ceil((new Date(proExpiresAt).getTime() - now.getTime()) / DAY_MS));
}

/** 지금 Pro 를 쓸 수 있는지 (proActive 가 없으면 등급으로 본다) */
export function isProNow(user: CurrentUser) {
  return user.proActive ?? user.grade === "PRO";
}

/** 오늘 신청하면 Basic 으로 돌아가는 시각 (30일째가 끝나는 다음 날 00:00) */
function proEndIfStartedToday(now = new Date()) {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  end.setDate(end.getDate() + PRO_DAYS);
  return end;
}

const BENEFITS = [
  `${PRO_DAYS}일 동안 1인 좌석을 시간 제한 없이 무료로 쓸 수 있어요.`,
  "회의실과 공용 장비는 Basic과 같은 요금이에요. 별도 할인은 없어요.",
  `신청한 날을 1일 차로 ${PRO_DAYS}일째가 끝나면 Basic으로 돌아가요. 자동으로 연장되지 않아요.`,
  "중간에 그만둬도 남은 기간 이용료는 돌려받을 수 없어요.",
  "Pro 기간에 무료로 잡은 1인 좌석은 Pro가 끝난 뒤 이용일이어도 무료예요. 다만 예약을 바꿀 수는 없어요.",
];

/**
 * Pro 신청 · 이용 기간 (운영 정책 v2.1).
 * Basic: 혜택 안내 + 99,000크레딧으로 신청. 모자라면 충전하러 가기.
 * Pro: 끝나는 시각과 남은 날. 수동으로 Basic 으로 돌리는 기능은 없다 (환불이 없어서)
 */
export function ProModal({ user, onClose }: { user: CurrentUser; onClose: () => void }) {
  const start = useStartPro();
  const [charging, setCharging] = useState(false);
  const isPro = isProNow(user);
  const balance = user.creditBalance ?? 0;
  const enough = balance >= PRO_FEE;

  return (
    <>
      <Modal
        open
        onClose={() => !start.isPending && onClose()}
        title={isPro ? "Pro 이용 중" : "Pro 신청"}
        footer={
          isPro ? (
            <Button size="lg" block variant="secondary" onClick={onClose}>
              닫기
            </Button>
          ) : enough ? (
            <Button
              size="lg"
              block
              disabled={start.isPending}
              onClick={() => start.mutate(undefined, { onSuccess: onClose })}
            >
              {start.isPending ? "신청하는 중…" : `${formatCredit(PRO_FEE)}으로 Pro 신청`}
            </Button>
          ) : (
            <Button size="lg" block onClick={() => setCharging(true)}>
              충전하러 가기
            </Button>
          )
        }
      >
        <div className="space-y-5 px-5 py-5 text-sm">
          {isPro ? (
            <div className="bg-accent-soft rounded-xl px-4 py-3">
              {user.proExpiresAt ? (
                <>
                  <p className="text-accent text-base font-bold">
                    {proDaysLeft(user.proExpiresAt)}일 남았어요
                  </p>
                  <p className="mt-1">
                    {formatDateTime(new Date(user.proExpiresAt))}에 Basic으로 돌아가요.
                  </p>
                </>
              ) : (
                <p>Pro를 이용 중이에요.</p>
              )}
            </div>
          ) : (
            <div className="bg-surface rounded-xl px-4 py-3">
              <p className="text-base font-bold">
                {formatCredit(PRO_FEE)} / {PRO_DAYS}일
              </p>
              <p className="text-sub mt-1">
                지금 신청하면 {formatDateTime(proEndIfStartedToday())}까지 Pro예요.
              </p>
            </div>
          )}

          <ul className="list-disc space-y-1.5 pl-5 leading-6">
            {BENEFITS.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>

          {!isPro && (
            <dl className="border-border space-y-1.5 border-t pt-4">
              <div className="flex justify-between">
                <dt className="text-sub">보유 크레딧</dt>
                <dd className="tabular-nums">{formatCredit(balance)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sub">신청 후 남는 크레딧</dt>
                <dd className={enough ? "tabular-nums" : "text-danger tabular-nums"}>
                  {formatCredit(Math.max(0, balance - PRO_FEE))}
                </dd>
              </div>
            </dl>
          )}
          {!isPro && !enough && (
            <p role="alert" className="text-danger">
              크레딧이 부족해요. {formatCredit(PRO_FEE - balance)}이 더 필요해요.
            </p>
          )}
          {start.isError && <p className="text-danger">{start.error.message}</p>}
        </div>
      </Modal>
      {charging && (
        <ChargeCreditModal initialAmount={PRO_FEE - balance} onClose={() => setCharging(false)} />
      )}
    </>
  );
}
