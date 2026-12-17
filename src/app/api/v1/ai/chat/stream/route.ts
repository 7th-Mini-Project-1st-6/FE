import type { NextRequest } from "next/server";
import { reply } from "@/features/assistant/server/mock-agent";
import { CHAT_MESSAGE_MAX, type ChatStreamEvent } from "@/features/assistant/types";

/**
 * POST /api/v1/ai/chat/stream (목업)
 * 본문 { conversationId, message } → text/event-stream
 * 이벤트: status → token(여러 번) → action_required(선택) → done | error
 * TODO(AI 담당): 백엔드 feat/connect-ai-backend 가 합쳐지면 이 경로를 백엔드로 넘긴다.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    conversationId?: unknown;
    message?: unknown;
  } | null;
  const conversationId = typeof body?.conversationId === "string" ? body.conversationId : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!conversationId || !message || message.length > CHAT_MESSAGE_MAX) {
    return Response.json(
      { code: "INVALID_REQUEST", message: `질문은 1~${CHAT_MESSAGE_MAX}자로 입력해 주세요.` },
      { status: 400 },
    );
  }

  const encoder = new TextEncoder();
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const stream = new ReadableStream({
    async start(controller) {
      const send = ({ event, data }: ChatStreamEvent) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        const result = await reply(conversationId, message);
        if (result.status) {
          send({ event: "status", data: { stage: "TOOL", message: result.status } });
          await sleep(500);
        }
        // 실제 모델처럼 몇 글자씩 나눠 보낸다
        for (let i = 0; i < result.answer.length; i += 3) {
          if (request.signal.aborted) return;
          send({ event: "token", data: { delta: result.answer.slice(i, i + 3) } });
          await sleep(20);
        }
        if (result.action) send({ event: "action_required", data: result.action });
        send({ event: "done", data: { requestId: crypto.randomUUID() } });
      } catch {
        send({
          event: "error",
          data: {
            errorCode: "AI_ERROR",
            message: "답변을 만들지 못했어요. 잠시 뒤 다시 물어봐 주세요.",
          },
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
