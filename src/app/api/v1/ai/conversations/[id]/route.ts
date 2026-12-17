import {
  buildAiBackendAuthHeaders,
  getAiBackendBaseUrl,
} from "@/features/assistant/server/backend-proxy";

/** DELETE /api/v1/ai/conversations/{id}: Spring Boot 백엔드의 대화 기록과 대기 중인 확인을 지운다 */
export async function DELETE(request: Request, ctx: RouteContext<"/api/v1/ai/conversations/[id]">) {
  const { id } = await ctx.params;
  const url = `${getAiBackendBaseUrl()}/api/v1/ai/conversations/${encodeURIComponent(id)}`;
  const authHeaders = await buildAiBackendAuthHeaders(request);

  try {
    const backendRes = await fetch(url, {
      method: "DELETE",
      headers: authHeaders,
      cache: "no-store",
    });
    return new Response(null, { status: backendRes.ok ? 204 : backendRes.status });
  } catch {
    return new Response(null, { status: 502 });
  }
}
