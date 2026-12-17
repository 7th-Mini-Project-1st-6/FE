import type { NextRequest } from "next/server";
import {
  buildAiBackendAuthHeaders,
  getAiBackendBaseUrl,
} from "@/features/assistant/server/backend-proxy";
import type { ConfirmResult } from "@/features/assistant/types";

/**
 * POST /api/v1/ai/actions/{token}/confirm?conversationId=
 * 확인 카드의 [확정] 요청을 Spring Boot 백엔드로 프록시한다.
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/ai/actions/[token]/confirm">,
) {
  const { token } = await ctx.params;
  const conversationId = request.nextUrl.searchParams.get("conversationId") ?? "";
  const query = conversationId ? `?${new URLSearchParams({ conversationId })}` : "";
  const url = `${getAiBackendBaseUrl()}/api/v1/ai/actions/${encodeURIComponent(token)}/confirm${query}`;
  const authHeaders = await buildAiBackendAuthHeaders(request);

  let backendRes: Response;
  try {
    backendRes = await fetch(url, {
      method: "POST",
      headers: authHeaders,
      cache: "no-store",
    });
  } catch {
    return Response.json(
      {
        success: false,
        errorCode: "BACKEND_UNAVAILABLE",
        message: "AI 상담 서버에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.",
      } satisfies ConfirmResult,
      { status: 502 },
    );
  }

  const body = (await backendRes.json().catch(() => null)) as
    ConfirmResult | { errorCode?: string; message?: string } | null;

  if (body && "success" in body) {
    return Response.json(body, { status: backendRes.status });
  }

  if (backendRes.status === 401 || backendRes.status === 403) {
    return Response.json(
      {
        success: false,
        errorCode: "UNAUTHORIZED",
        message: body?.message ?? "로그인이 필요해요.",
      } satisfies ConfirmResult,
      { status: backendRes.status },
    );
  }

  return Response.json(
    {
      success: false,
      errorCode: body?.errorCode ?? String(backendRes.status),
      message: body?.message ?? "요청을 확정하지 못했어요.",
    } satisfies ConfirmResult,
    { status: backendRes.status },
  );
}
