import { balanceOf } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";

/** GET /api/credits/balance — 잔액 · 충전 가능 금액 (목업, 백엔드와 같은 모양) */
export async function GET() {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  return Response.json(balanceOf(me.id));
}
