import type { ChatRequest, ChatStreamEvent, ConfirmResult } from "../types";

const BASE = "/api/v1/ai";

function buildAuthHeaders(extra?: Record<string, string>): Headers {
  const headers = new Headers(extra);
  const token =
    typeof window !== "undefined" ? window.localStorage.getItem("accessToken") : null;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

/**
 * 질문을 보내고 답을 스트림으로 받는다.
 * 스트림 요청이 POST라 EventSource 대신 fetch로 받아 SSE 형식을 직접 나눈다.
 */
export async function streamChat(
  request: ChatRequest,
  onEvent: (event: ChatStreamEvent) => void,
  signal: AbortSignal,
) {
  const res = await fetch(`${BASE}/chat/stream`, {
    method: "POST",
    headers: buildAuthHeaders({
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    }),
    body: JSON.stringify(request),
    signal,
  });
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    if (res.status === 401) {
      throw new Error(body?.message ?? "로그인이 필요합니다. 로그인 후 다시 이용해 주세요.");
    }
    throw new Error(body?.message ?? "답변을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.");
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value.replaceAll("\r\n", "\n");
    let end: number;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
      }
      if (!data.length) continue;
      try {
        onEvent({ event, data: JSON.parse(data.join("\n")) } as ChatStreamEvent);
      } catch {
        // 형식이 맞지 않는 이벤트는 건너뛴다
      }
    }
  }
}

export async function confirmAction(token: string, conversationId: string): Promise<ConfirmResult> {
  const params = new URLSearchParams({ conversationId });
  const res = await fetch(`${BASE}/actions/${encodeURIComponent(token)}/confirm?${params}`, {
    method: "POST",
    headers: buildAuthHeaders(),
  });
  const body = (await res.json().catch(() => null)) as ConfirmResult | { message?: string } | null;
  if (body && "success" in body) return body;
  return {
    success: false,
    errorCode: String(res.status),
    message: body?.message ?? "요청을 확정하지 못했어요.",
  };
}

export async function deleteConversation(conversationId: string) {
  await fetch(`${BASE}/conversations/${encodeURIComponent(conversationId)}`, {
    method: "DELETE",
    headers: buildAuthHeaders(),
  }).catch(() => undefined);
}
