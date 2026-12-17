/**
 * 크레딧 결제 (백엔드 feat/reservation-payment).
 * 1크레딧 = 1원. 회의실 · 장비 요금은 원으로 보여 주고, 결제 · 환불 · 잔액은 크레딧으로 보여 준다.
 */

/** 목업에서 처음 가입한 회원에게 주는 크레딧. 백엔드는 아직 0으로 시작한다 */
export const SIGNUP_CREDIT = 100_000;

export function formatCredit(amount: number) {
  return `${amount.toLocaleString()} 크레딧`;
}
