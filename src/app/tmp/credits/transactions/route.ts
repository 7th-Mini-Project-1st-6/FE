import type { NextRequest } from "next/server";
import { creditTransactions } from "@/features/member/server/credit-store";
import { getMe } from "@/features/member/server/member-repository";

/**
 * GET /api/credits/transactions?page=0&size=10 — 크레딧 거래 내역 (목업, 백엔드와 같은 모양, 최신순)
 * page 0 이상, size 1~100. 벗어나면 400
 */
export async function GET(request: NextRequest) {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  const params = request.nextUrl.searchParams;
  const page = Number(params.get("page") ?? 0);
  const size = Number(params.get("size") ?? 10);
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > 100) {
    return Response.json({ message: "page 는 0 이상, size 는 1~100 이에요." }, { status: 400 });
  }
  return Response.json(creditTransactions(me.id, page, size));
}
