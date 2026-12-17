import "server-only";
import { PRO_DAYS, PRO_FEE } from "@/lib/policy";
import { addDays, parseDate, toDateString } from "@/lib/date";
import { formatCredit } from "@/lib/credit";
import { creditOf, deductCredit } from "./credit-store";

/**
 * Pro 이용 기간 (서버 전용, 목업, 운영 정책 v2.1).
 * 신청한 날을 1일 차로 30일째가 끝나는 다음 날 00:00(KST)에 Basic 으로 돌아간다. 자동 갱신 · 환불은 없다.
 * TODO(백엔드): Pro 신청 API와 회원 정보의 proUntil 이 아직 없다.
 */

const store = globalThis as unknown as { __meetroomProUntil?: Map<string, string> };

function periods() {
  store.__meetroomProUntil ??= new Map();
  return store.__meetroomProUntil;
}

export function proUntilOf(userId: string): string | null {
  return periods().get(userId) ?? null;
}

export function clearPro(userId: string) {
  periods().delete(userId);
}

/** 오늘 신청하면 Basic 으로 돌아가는 시각 (30일째가 끝나는 다음 날 00:00) */
export function proEndFrom(now: Date) {
  return parseDate(addDays(toDateString(now), PRO_DAYS));
}

export type StartProResult =
  { ok: true; proUntil: string } | { ok: false; status: 409; message: string };

/** 이용료를 빼고 Pro 기간을 시작한다. 이미 Pro 이거나 크레딧이 모자라면 409 */
export function startPro(userId: string, alreadyPro: boolean, now = new Date()): StartProResult {
  if (alreadyPro) {
    return {
      ok: false,
      status: 409,
      message: "이미 Pro를 이용 중이에요. 기간이 끝난 뒤 다시 신청해 주세요.",
    };
  }
  if (!deductCredit(userId, PRO_FEE, "PRO", `Pro ${PRO_DAYS}일 이용료`)) {
    return {
      ok: false,
      status: 409,
      message: `보유 크레딧이 부족해요. (필요 ${formatCredit(PRO_FEE)}, 보유 ${formatCredit(creditOf(userId))})`,
    };
  }
  const proUntil = proEndFrom(now).toISOString();
  periods().set(userId, proUntil);
  return { ok: true, proUntil };
}
