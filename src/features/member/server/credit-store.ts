import "server-only";
import { toLocalDateTime } from "@/lib/date";
import {
  CREDIT_MAX_BALANCE,
  SIGNUP_CREDIT,
  chargeableAmount,
  type CreditBalance,
  type CreditTransaction,
  type CreditTransactionPage,
  type CreditTransactionType,
} from "@/lib/credit";

/**
 * 회원 크레딧 잔액과 거래 내역 (서버 전용, 목업. 백엔드 크레딧 원장과 같은 모양).
 * 결제하면 빼고, 24시간 이상 전에 취소하면 되돌리고, 충전하면 더한다 (충전 뒤 잔액은 최대 100,000).
 */

type Wallet = { balance: number; history: CreditTransaction[] };

const store = globalThis as unknown as {
  __meetroomWallets?: Map<string, Wallet>;
  __meetroomCreditSeq?: number;
};

function wallet(userId: string): Wallet {
  store.__meetroomWallets ??= new Map();
  const map = store.__meetroomWallets;
  if (!map.has(userId)) map.set(userId, { balance: SIGNUP_CREDIT, history: [] });
  return map.get(userId)!;
}

/** amount 는 양수. 잔액이 늘지 줄지는 type 으로 정한다 */
function record(
  w: Wallet,
  transactionType: CreditTransactionType,
  amount: number,
  reservationId: string | null,
) {
  const balanceBefore = w.balance;
  const plus = transactionType === "CHARGE" || transactionType === "RESERVATION_REFUND";
  w.balance += plus ? amount : -amount;
  store.__meetroomCreditSeq = (store.__meetroomCreditSeq ?? 0) + 1;
  w.history.unshift({
    id: store.__meetroomCreditSeq,
    reservationId,
    transactionType,
    amount,
    balanceBefore,
    balanceAfter: w.balance,
    createdAt: toLocalDateTime(new Date()),
  });
}

export function creditOf(userId: string): number {
  return wallet(userId).balance;
}

/** GET /api/credits/balance · POST /api/credits/charge 응답 */
export function balanceOf(userId: string): CreditBalance {
  const creditBalance = creditOf(userId);
  return {
    creditBalance,
    maxChargeBalance: CREDIT_MAX_BALANCE,
    chargeableAmount: chargeableAmount(creditBalance),
  };
}

/** 최신순 페이징 (page 는 0부터) */
export function creditTransactions(
  userId: string,
  page: number,
  size: number,
): CreditTransactionPage {
  const all = wallet(userId).history;
  const totalPages = Math.ceil(all.length / size);
  return {
    content: all.slice(page * size, page * size + size),
    page,
    size,
    totalElements: all.length,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}

/** 잔액이 모자라면 false (아무것도 빼지 않는다). 0크레딧이면 기록하지 않는다 */
export function deductCredit(
  userId: string,
  amount: number,
  type: "RESERVATION_PAYMENT" | "PRO_SUBSCRIPTION",
  reservationId: string | null = null,
): boolean {
  const w = wallet(userId);
  if (w.balance < amount) return false;
  if (amount > 0) record(w, type, amount, reservationId);
  return true;
}

/** 예약 취소 반환. 상한(100,000)을 넘어도 돌려준다 */
export function restoreCredit(userId: string, amount: number, reservationId: string) {
  if (amount > 0) record(wallet(userId), "RESERVATION_REFUND", amount, reservationId);
}

/** 충전. 충전 뒤 잔액이 상한을 넘으면 false (아무것도 더하지 않는다) */
export function chargeCredit(userId: string, amount: number): boolean {
  const w = wallet(userId);
  if (w.balance + amount > CREDIT_MAX_BALANCE) return false;
  record(w, "CHARGE", amount, null);
  return true;
}
