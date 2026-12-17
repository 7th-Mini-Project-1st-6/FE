"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { RESERVATIONS_QUERY_KEY } from "@/features/reservations/hooks/useMyReservations";
import { confirmAction, deleteConversation, streamChat } from "../api/chat";
import type { PreparedAction } from "../types";

export type ActionState = "waiting" | "confirming" | "done" | "canceled" | "failed";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** 답을 만드는 동안 보여 줄 진행 상황 ("내 예약을 조회하는 중") */
  status: string | null;
  streaming: boolean;
  error: boolean;
  action: (PreparedAction & { state: ActionState; result: string | null }) | null;
};

const newId = () => crypto.randomUUID();

/** 챗봇 대화 상태. 대화는 창을 닫아도 남고, [새 대화]를 누르면 지운다 */
export function useAssistantChat() {
  const queryClient = useQueryClient();
  // 대화 id는 첫 질문을 보낼 때 만든다 (렌더 중에 무작위 값을 만들지 않는다)
  const conversationRef = useRef<string | null>(null);
  const conversationId = () => (conversationRef.current ??= newId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const update = useCallback((id: string, patch: (m: ChatMessage) => Partial<ChatMessage>) => {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...patch(m) } : m)));
  }, []);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || streaming) return;
      const answerId = newId();
      setMessages((list) => [
        ...list,
        {
          id: newId(),
          role: "user",
          text: message,
          status: null,
          streaming: false,
          error: false,
          action: null,
        },
        {
          id: answerId,
          role: "assistant",
          text: "",
          status: null,
          streaming: true,
          error: false,
          action: null,
        },
      ]);
      setStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        await streamChat(
          { conversationId: conversationId(), message },
          (e) => {
            if (e.event === "status") update(answerId, () => ({ status: e.data.message }));
            else if (e.event === "token")
              update(answerId, (m) => ({ text: m.text + e.data.delta, status: null }));
            else if (e.event === "action_required")
              update(answerId, () => ({ action: { ...e.data, state: "waiting", result: null } }));
            else if (e.event === "error")
              update(answerId, () => ({ text: e.data.message, error: true, status: null }));
          },
          controller.signal,
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          update(answerId, () => ({
            text: err instanceof Error ? err.message : "답변을 받지 못했어요.",
            error: true,
          }));
        }
      } finally {
        update(answerId, (m) => ({
          streaming: false,
          status: null,
          // 중간에 멈춰 아무것도 못 받은 경우
          text: m.text || (controller.signal.aborted ? "답변을 멈췄어요." : m.text),
        }));
        if (abortRef.current === controller) abortRef.current = null;
        setStreaming(false);
      }
    },
    [streaming, update],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const setAction = (id: string, state: ActionState, result: string | null = null) =>
    update(id, (m) => ({ action: m.action && { ...m.action, state, result } }));

  const confirm = useCallback(
    async (messageId: string, token: string) => {
      setAction(messageId, "confirming");
      const result = await confirmAction(token, conversationId());
      setAction(messageId, result.success ? "done" : "failed", result.message);
      if (result.success) {
        // 예약 현황 · 시간표가 바로 맞도록 새로 받는다
        queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["room-availability"] });
        queryClient.invalidateQueries({ queryKey: ["rooms"] });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient],
  );

  const cancelAction = useCallback(
    (messageId: string) => setAction(messageId, "canceled", "요청을 취소했어요."),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    if (conversationRef.current) void deleteConversation(conversationRef.current);
    conversationRef.current = null;
    setMessages([]);
  }, []);

  return { messages, streaming, send, stop, confirm, cancelAction, reset };
}
