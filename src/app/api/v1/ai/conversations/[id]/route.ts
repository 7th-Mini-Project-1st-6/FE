import { clearConversation } from "@/features/assistant/server/mock-agent";

/** DELETE /api/v1/ai/conversations/{id} (목업): 대화 기록과 기다리던 확인을 지운다 */
export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/v1/ai/conversations/[id]">,
) {
  const { id } = await ctx.params;
  clearConversation(id);
  return new Response(null, { status: 204 });
}
