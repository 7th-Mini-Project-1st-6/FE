import "server-only";
import { SIGNUP_CREDIT } from "@/lib/credit";

/**
 * 회원 크레딧 잔액 (서버 전용, 목업).
 * 백엔드 feat/reservation-payment 처럼 결제하면 차감하고, 24시간 이상 전에 취소하면 되돌린다.
 * 처음 보는 회원은 가입 크레딧(SIGNUP_CREDIT)으로 시작한다.
 * TODO(백엔드): 백엔드는 지금 0으로 시작하고 충전 API가 없다. 잔액도 GET /api/members/me 에 없어 추가를 요청했다.
 */

const store = globalThis as unknown as { __meetroomCredits?: Map<string, number> };

function balances() {
  store.__meetroomCredits ??= new Map();
  return store.__meetroomCredits;
}

export function creditOf(userId: string): number {
  const map = balances();
  if (!map.has(userId)) map.set(userId, SIGNUP_CREDIT);
  return map.get(userId)!;
}

/** 잔액이 모자라면 false (아무것도 빼지 않는다) */
export function deductCredit(userId: string, amount: number): boolean {
  const balance = creditOf(userId);
  if (balance < amount) return false;
  balances().set(userId, balance - amount);
  return true;
}

export function restoreCredit(userId: string, amount: number) {
  balances().set(userId, creditOf(userId) + amount);
}
