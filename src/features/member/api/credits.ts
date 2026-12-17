import type { CreditTransaction } from "@/lib/credit";
import type { CurrentUser } from "../types";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

/** 크레딧 충전. 충전 뒤 잔액을 돌려준다 */
export async function chargeCredit(amount: number): Promise<{ balance: number }> {
  const res = await fetch("/api/credits/charge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function fetchCreditHistory(): Promise<CreditTransaction[]> {
  const res = await fetch("/api/credits/history");
  if (!res.ok) throw await readError(res);
  return res.json();
}

/** Pro 신청. 바뀐 회원 정보를 돌려준다 */
export async function startPro(): Promise<CurrentUser> {
  const res = await fetch("/api/members/me/pro", { method: "POST" });
  if (!res.ok) throw await readError(res);
  return res.json();
}
