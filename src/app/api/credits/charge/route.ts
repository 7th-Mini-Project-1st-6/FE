import { balanceOf, chargeCredit, creditOf } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";
import { CREDIT_MAX_BALANCE, validateCharge } from "@/lib/credit";

/**
 * POST /api/credits/charge — 크레딧 충전 (목업, 백엔드와 같은 모양). body { amount }
 * amount 는 1~100,000 정수 (아니면 400). 충전 뒤 잔액이 100,000을 넘으면 409.
 * 응답 { creditBalance, maxChargeBalance, chargeableAmount }. 실제 결제 없이 바로 더한다 (모의 충전)
 */
export async function POST(request: Request) {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { amount?: unknown } | null;
  const amount = Number(body?.amount);
  if (!Number.isInteger(amount) || amount < 1 || amount > CREDIT_MAX_BALANCE) {
    return Response.json({ message: "충전 금액은 1~100,000 크레딧이에요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (!chargeCredit(me.id, amount)) {
    return Response.json({ message: validateCharge(amount, creditOf(me.id)) }, { status: 409 });
  }
  return Response.json(balanceOf(me.id));
}
