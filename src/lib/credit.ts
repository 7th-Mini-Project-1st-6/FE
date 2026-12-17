/**
 * 크레딧 (운영 정책 v2.1). 1크레딧 = 1원.
 * 요금 · 결제 · 환불 · 잔액을 모두 크레딧으로 보여 준다.
 */

/** 목업에서 처음 가입한 회원에게 주는 크레딧. 백엔드는 아직 0으로 시작한다 */
export const SIGNUP_CREDIT = 100_000;

/** 충전한 뒤 잔액은 이 값을 넘을 수 없다 */
export const CREDIT_MAX_BALANCE = 100_000;

/** 충전 화면의 빠른 금액 버튼 */
export const CHARGE_PRESETS = [10_000, 30_000, 50_000] as const;

export function formatCredit(amount: number) {
  return `${amount.toLocaleString()} 크레딧`;
}

/** 이 금액을 지금 충전할 수 있는지. 문제가 없으면 null, 있으면 안내 문구 */
export function validateCharge(amount: number, balance: number): string | null {
  if (!Number.isInteger(amount) || amount <= 0) return "충전할 크레딧을 입력해 주세요.";
  if (balance + amount > CREDIT_MAX_BALANCE) {
    const room = Math.max(0, CREDIT_MAX_BALANCE - balance);
    return room > 0
      ? `충전 뒤 잔액은 최대 ${formatCredit(CREDIT_MAX_BALANCE)}이에요. 지금은 ${formatCredit(room)}까지 충전할 수 있어요.`
      : `잔액이 이미 최대(${formatCredit(CREDIT_MAX_BALANCE)})라 충전할 수 없어요.`;
  }
  return null;
}

/** 크레딧 내역 한 줄. amount 는 더해지면 +, 빠지면 - */
export type CreditTransaction = {
  id: string;
  type: "SIGNUP" | "CHARGE" | "PAYMENT" | "REFUND" | "PRO";
  amount: number;
  /** 이 거래 뒤 잔액 */
  balance: number;
  description: string;
  createdAt: string;
};

export const CREDIT_TYPE_LABEL: Record<CreditTransaction["type"], string> = {
  SIGNUP: "가입",
  CHARGE: "충전",
  PAYMENT: "결제",
  REFUND: "환불",
  PRO: "Pro 신청",
};
