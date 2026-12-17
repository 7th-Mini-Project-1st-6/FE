import type { NextRequest } from "next/server";
import {
  buildAiBackendAuthHeaders,
  getAiBackendBaseUrl,
} from "@/features/assistant/server/backend-proxy";
import { CHAT_MESSAGE_MAX } from "@/features/assistant/types";

/**
 * POST /api/v1/ai/chat/stream
 * 본문 { conversationId, message } → Spring Boot SSE 스트림(/api/v1/ai/chat/stream) 프록시
 * 이벤트: status → token(여러 번) → action_required(선택) → done | error
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    conversationId?: unknown;
    message?: unknown;
  } | null;
  const conversationId = typeof body?.conversationId === "string" ? body.conversationId.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!conversationId || !message || message.length > CHAT_MESSAGE_MAX) {
    return Response.json(
      { code: "INVALID_REQUEST", message: `질문은 1~${CHAT_MESSAGE_MAX}자로 입력해 주세요.` },
      { status: 400 },
    );
  }

  const authHeaders = await buildAiBackendAuthHeaders(request);
  const url = `${getAiBackendBaseUrl()}/api/v1/ai/chat/stream`;

  let backendRes: Response;
  try {
    backendRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...authHeaders,
      },
      body: JSON.stringify({ conversationId, message }),
      signal: request.signal,
      cache: "no-store",
    });
  } catch {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    return Response.json(
      {
        errorCode: "BACKEND_UNAVAILABLE",
        message: "AI 상담 서버에 연결할 수 없어요. 잠시 뒤 다시 물어봐 주세요.",
      },
      { status: 502 },
    );
  }

  if (!backendRes.ok) {
    const errBody = (await backendRes.json().catch(() => null)) as {
      errorCode?: string;
      code?: string;
      message?: string;
    } | null;
    return Response.json(
      {
        errorCode: errBody?.errorCode ?? errBody?.code ?? String(backendRes.status),
        message: errBody?.message ?? "답변을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.",
      },
      { status: backendRes.status },
    );
  }

  if (!backendRes.body) {
    return Response.json(
      {
        errorCode: "EMPTY_STREAM",
        message: "답변 스트림을 열지 못했어요. 잠시 뒤 다시 물어봐 주세요.",
      },
      { status: 502 },
    );
  }

  return new Response(backendRes.body, {
    status: backendRes.status,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
