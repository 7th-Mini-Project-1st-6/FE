import "server-only";
import { randomUUID } from "crypto";
import { CREDIT_MAX_BALANCE, SIGNUP_CREDIT, type CreditTransaction } from "@/lib/credit";

/**
 * 회원 크레딧 잔액과 내역 (서버 전용, 목업).
 * 결제하면 빼고, 24시간 이상 전에 취소하면 되돌리고, 충전하면 더한다 (충전 뒤 잔액은 최대 100,000).
 * 처음 보는 회원은 가입 크레딧(SIGNUP_CREDIT)으로 시작한다.
 * TODO(백엔드): 백엔드는 지금 0으로 시작하고 충전 · 내역 API가 없다. 잔액도 GET /api/members/me 에 없어 추가를 요청했다.
 */

type Wallet = { balance: number; history: CreditTransaction[] };

const store = globalThis as unknown as { __meetroomWallets?: Map<string, Wallet> };

function wallet(userId: string): Wallet {
  store.__meetroomWallets ??= new Map();
  const map = store.__meetroomWallets;
  if (!map.has(userId)) {
    map.set(userId, {
      balance: SIGNUP_CREDIT,
      history: [
        {
          id: randomUUID(),
          type: "SIGNUP",
          amount: SIGNUP_CREDIT,
          balance: SIGNUP_CREDIT,
          description: "가입 축하 크레딧",
          createdAt: new Date().toISOString(),
        },
      ],
    });
  }
  return map.get(userId)!;
}

function record(w: Wallet, type: CreditTransaction["type"], amount: number, description: string) {
  w.balance += amount;
  w.history.unshift({
    id: randomUUID(),
    type,
    amount,
    balance: w.balance,
    description,
    createdAt: new Date().toISOString(),
  });
}

export function creditOf(userId: string): number {
  return wallet(userId).balance;
}

/** 최근 내역부터 */
export function creditHistory(userId: string): CreditTransaction[] {
  return wallet(userId).history;
}

/** 잔액이 모자라면 false (아무것도 빼지 않는다) */
export function deductCredit(
  userId: string,
  amount: number,
  type: "PAYMENT" | "PRO",
  description: string,
): boolean {
  const w = wallet(userId);
  if (w.balance < amount) return false;
  record(w, type, -amount, description);
  return true;
}

export function restoreCredit(userId: string, amount: number, description: string) {
  record(wallet(userId), "REFUND", amount, description);
}

/** 충전. 충전 뒤 잔액이 상한을 넘으면 false (아무것도 더하지 않는다) */
export function chargeCredit(userId: string, amount: number): boolean {
  const w = wallet(userId);
  if (w.balance + amount > CREDIT_MAX_BALANCE) return false;
  record(w, "CHARGE", amount, "크레딧 충전");
  return true;
}
