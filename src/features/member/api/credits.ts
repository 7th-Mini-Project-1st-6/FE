import type { CreditBalance, CreditTransactionPage } from "@/lib/credit";
import type { CurrentUser, MemberGrade } from "../types";
import { withAuthHeaders } from "./me";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

/** 크레딧 충전 (POST /api/credits/charge). 충전 뒤 잔액 · 충전 가능 금액을 돌려준다 */
export async function chargeCredit(amount: number): Promise<CreditBalance> {
  const res = await fetch("/api/credits/charge", {
    method: "POST",
    headers: withAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ amount }),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}

/** 잔액 · 충전 가능 금액 (GET /api/credits/balance) */
export async function fetchCreditBalance(): Promise<CreditBalance> {
  const res = await fetch("/api/credits/balance", {
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}

/** 크레딧 거래 내역 (GET /api/credits/transactions, 최신순, page 는 0부터) */
export async function fetchCreditTransactions(page = 0, size = 10): Promise<CreditTransactionPage> {
  const res = await fetch(`/api/credits/transactions?page=${page}&size=${size}`, {
    headers: withAuthHeaders(),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}

/** 등급 변경 (PATCH /api/members/me/grade). PRO = Pro 이용권 구매. 바뀐 회원 정보를 돌려준다 */
export async function changeGrade(grade: MemberGrade): Promise<CurrentUser> {
  const res = await fetch("/api/members/me/grade", {
    method: "PATCH",
    headers: withAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ grade }),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}
