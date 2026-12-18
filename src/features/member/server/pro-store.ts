import "server-only";
import { PRO_DAYS, PRO_FEE } from "@/lib/policy";
import { addDays, parseDate, toDateString, toLocalDateTime } from "@/lib/date";
import { formatCredit } from "@/lib/credit";
import { creditOf, deductCredit } from "./credit-store";

/**
 * Pro 이용 기간 (서버 전용, 목업, 운영 정책 v2.1. 백엔드 PATCH /api/members/me/grade 와 같은 규칙).
 * 신청한 날을 1일 차로 30일째가 끝나는 다음 날 00:00(KST)에 Basic 으로 돌아간다. 자동 갱신 · 환불은 없다.
 * 끝난 뒤에도 마지막 이용 기간(시작 · 만료 시각)은 남겨 둔다.
 */

export type ProPeriod = { proStartedAt: string; proExpiresAt: string };

const store = globalThis as unknown as { __meetroomProPeriods?: Map<string, ProPeriod> };

function periods() {
  store.__meetroomProPeriods ??= new Map();
  return store.__meetroomProPeriods;
}

/** 마지막 Pro 이용 기간. 신청한 적이 없으면 null */
export function proPeriodOf(userId: string): ProPeriod | null {
  return periods().get(userId) ?? null;
}

/** 지금 Pro 를 쓸 수 있는지 */
export function isProActive(period: ProPeriod | null, now = new Date()) {
  return !!period && now < new Date(period.proExpiresAt);
}

/** 오늘 신청하면 Basic 으로 돌아가는 시각 (30일째가 끝나는 다음 날 00:00) */
export function proEndFrom(now: Date) {
  return parseDate(addDays(toDateString(now), PRO_DAYS));
}

export type StartProResult =
  { ok: true; period: ProPeriod } | { ok: false; status: 409; message: string };

/** 이용료를 빼고 Pro 기간을 시작한다. 이미 이용 중이거나 크레딧이 모자라면 409 */
export function startPro(userId: string, now = new Date()): StartProResult {
  if (isProActive(proPeriodOf(userId), now)) {
    return {
      ok: false,
      status: 409,
      message: "이미 Pro를 이용 중이에요. 기간이 끝난 뒤 다시 신청해 주세요.",
    };
  }
  if (!deductCredit(userId, PRO_FEE, "PRO_SUBSCRIPTION")) {
    return {
      ok: false,
      status: 409,
      message: `보유 크레딧이 부족해요. (필요 ${formatCredit(PRO_FEE)}, 보유 ${formatCredit(creditOf(userId))})`,
    };
  }
  const period = {
    proStartedAt: toLocalDateTime(now),
    proExpiresAt: toLocalDateTime(proEndFrom(now)),
  };
  periods().set(userId, period);
  return { ok: true, period };
}
