import type { NextRequest } from "next/server";
import { confirmAction } from "@/features/assistant/server/mock-agent";
import { requireLogin } from "@/features/member/server/require-login";

/**
 * POST /api/v1/ai/actions/{token}/confirm?conversationId= (목업)
 * 확인 카드의 [확정]. 토큰은 한 번만 쓸 수 있다.
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/ai/actions/[token]/confirm">,
) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { token } = await ctx.params;
  const conversationId = request.nextUrl.searchParams.get("conversationId") ?? "";
  const result = await confirmAction(token, conversationId);
  return Response.json(result, { status: result.success ? 200 : 409 });
}
