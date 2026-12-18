/**
 * 크레딧 (운영 정책 v2.1). 1크레딧 = 1원.
 * 요금 · 결제 · 환불 · 잔액을 모두 크레딧으로 보여 준다.
 */

/**
 * 목업에서 처음 보는 회원의 시작 잔액 (백엔드 seed 회원과 같은 100,000).
 * 내역에는 남기지 않는다. TODO(백엔드): 새로 가입한 회원의 시작 크레딧은 확인 필요 (지금은 0으로 보인다)
 */
export const SIGNUP_CREDIT = 100_000;

/** 충전한 뒤 잔액은 이 값을 넘을 수 없다 */
export const CREDIT_MAX_BALANCE = 100_000;

/** 충전 화면의 빠른 금액 버튼 */
export const CHARGE_PRESETS = [10_000, 30_000, 50_000] as const;

export function formatCredit(amount: number) {
  return `${amount.toLocaleString()} 크레딧`;
}

/** 지금 더 충전할 수 있는 크레딧 (예약 환불로 상한을 넘었으면 0) */
export function chargeableAmount(balance: number) {
  return Math.max(0, CREDIT_MAX_BALANCE - balance);
}

/**
 * 이 금액을 지금 충전할 수 있는지. 문제가 없으면 null, 있으면 안내 문구.
 * 백엔드: 1~100,000 정수가 아니면 400, 충전 뒤 잔액이 100,000을 넘으면 409
 */
export function validateCharge(amount: number, balance: number): string | null {
  if (!Number.isInteger(amount) || amount < 1 || amount > CREDIT_MAX_BALANCE) {
    return "충전할 크레딧을 입력해 주세요.";
  }
  if (balance + amount > CREDIT_MAX_BALANCE) {
    const room = Math.max(0, CREDIT_MAX_BALANCE - balance);
    return room > 0
      ? `충전 뒤 잔액은 최대 ${formatCredit(CREDIT_MAX_BALANCE)}이에요. 지금은 ${formatCredit(room)}까지 충전할 수 있어요.`
      : `잔액이 이미 최대(${formatCredit(CREDIT_MAX_BALANCE)})라 충전할 수 없어요.`;
  }
  return null;
}

/** 잔액 · 충전 가능 금액 (POST /api/credits/charge, GET /api/credits/balance 응답) */
export type CreditBalance = {
  creditBalance: number;
  maxChargeBalance: number;
  chargeableAmount: number;
};

export type CreditTransactionType =
  "CHARGE" | "RESERVATION_PAYMENT" | "RESERVATION_REFUND" | "PRO_SUBSCRIPTION";

/** 크레딧 거래 한 줄 (GET /api/credits/transactions). amount 는 항상 양수 */
export type CreditTransaction = {
  id: number;
  /** 충전 · Pro 구매는 null */
  reservationId: string | null;
  transactionType: CreditTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  /** "YYYY-MM-DDTHH:mm:ss" (KST) */
  createdAt: string;
};

export type CreditTransactionPage = {
  content: CreditTransaction[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export const CREDIT_TYPE_LABEL: Record<CreditTransactionType, string> = {
  CHARGE: "충전",
  RESERVATION_PAYMENT: "예약 결제",
  RESERVATION_REFUND: "예약 취소 반환",
  PRO_SUBSCRIPTION: "Pro 이용권",
};

/** 잔액이 늘어나는 거래인지 */
export function isCreditIn(type: CreditTransactionType) {
  return type === "CHARGE" || type === "RESERVATION_REFUND";
}
