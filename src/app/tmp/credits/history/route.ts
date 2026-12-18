import { creditHistory } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";

/**
 * GET /api/credits/history — 내 크레딧 내역 (목업, 최근 것부터)
 * 응답: [{ id, type: SIGNUP|CHARGE|PAYMENT|REFUND|PRO, amount(+/-), balance, description, createdAt }]
 */
export async function GET() {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  return Response.json(creditHistory(me.id));
}
