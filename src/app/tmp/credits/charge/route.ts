import { chargeCredit, creditOf } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";
import { validateCharge } from "@/lib/credit";

/**
 * POST /api/credits/charge — 크레딧 충전 (목업). body { amount }
 * 충전 뒤 잔액은 최대 100,000크레딧이고 넘으면 400. 응답 { balance }
 * TODO(백엔드): 충전 API가 아직 없다. 실제 결제(PG)는 붙이지 않고 바로 더한다
 */
export async function POST(request: Request) {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { amount?: unknown } | null;
  const amount = Number(body?.amount);
  const error = validateCharge(amount, creditOf(me.id));
  if (error) return Response.json({ message: error }, { status: 400 });
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (!chargeCredit(me.id, amount)) {
    return Response.json({ message: validateCharge(amount, creditOf(me.id)) }, { status: 400 });
  }
  return Response.json({ balance: creditOf(me.id) });
}
