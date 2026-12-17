"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, Icon, IconButton } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { cn } from "@/lib/cn";
import { useAssistantChat, type ChatMessage } from "../hooks/useAssistantChat";
import { CHAT_MESSAGE_MAX, SUGGESTED_QUESTIONS } from "../types";

/**
 * 모든 화면 오른쪽 아래에 떠 있는 AI 상담 (서비스 운영 정책 · 내 예약 · 빈 공간).
 * PC는 오른쪽 아래 창, 모바일은 전체 화면으로 열린다. 로그인 화면에서는 숨긴다.
 */
export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const chat = useAssistantChat();

  // 주소를 읽는 버튼만 Suspense로 감싼다. 대화 상태는 밖에 두어 화면을 옮겨도 남는다
  return (
    <>
      {!open && (
        <Suspense fallback={null}>
          <LauncherButton onOpen={() => setOpen(true)} />
        </Suspense>
      )}
      {open && <ChatPanel chat={chat} onClose={() => setOpen(false)} />}
    </>
  );
}

function LauncherButton({ onOpen }: { onOpen: () => void }) {
  const pathname = usePathname();
  if (pathname.startsWith("/login")) return null;
  // 모바일 공간 상세는 하단 예약 바와 겹쳐서 버튼을 숨긴다 (PC에서는 보인다)
  const hideOnMobile = /^\/rooms\/[^/]+$/.test(pathname);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="AI 상담 열기"
      className={cn(
        "bg-accent text-on-accent fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex h-14 items-center gap-2 rounded-full pr-5 pl-4 font-semibold shadow-lg transition hover:opacity-90 sm:right-6 sm:bottom-6",
        hideOnMobile && "max-lg:hidden",
      )}
    >
      <Icon name="chat" size={22} />
      <span className="text-sm">AI 상담</span>
    </button>
  );
}

function ChatPanel({
  chat,
  onClose,
}: {
  chat: ReturnType<typeof useAssistantChat>;
  onClose: () => void;
}) {
  const { data: user } = useCurrentUser();
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const last = chat.messages.at(-1);

  useEffect(() => inputRef.current?.focus(), []);

  // 새 메시지 · 글자가 들어오면 맨 아래로
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [chat.messages.length, last?.text, last?.action?.state]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (!input.trim() || chat.streaming) return;
    void chat.send(input);
    setInput("");
  }

  function onInputKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter로 보내고 Shift+Enter로 줄바꿈. 한글 조합 중 Enter는 무시한다
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  }

  return (
    <section
      role="dialog"
      aria-label="AI 상담"
      className={cn(
        "bg-bg fixed inset-0 z-50 flex flex-col",
        "sm:border-border sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(640px,calc(100dvh-3rem))] sm:w-[380px] sm:rounded-2xl sm:border sm:shadow-2xl",
      )}
    >
      <header className="border-border flex items-center gap-2 border-b py-2 pr-2 pl-4">
        <div className="bg-accent-soft text-accent flex size-8 items-center justify-center rounded-full">
          <Icon name="chat" size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">AI 상담</h2>
          <p className="text-sub truncate text-xs">운영 정책 · 내 예약 · 빈 공간을 물어보세요</p>
        </div>
        {chat.messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={chat.reset}>
            <Icon name="refresh" size={14} />새 대화
          </Button>
        )}
        <IconButton icon="close" label="AI 상담 닫기" onClick={onClose} />
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        <Bubble role="assistant">
          안녕하세요! 예약 · 취소 · 환불 규정이나 내 예약, 빈 공간을 물어보세요.
          {!user && (
            <>
              {"\n"}
              <span className="text-sub text-xs">
                내 예약 조회와 예약 · 취소는{" "}
                <Link
                  href="/login"
                  className="text-accent font-semibold underline"
                  onClick={onClose}
                >
                  로그인
                </Link>{" "}
                후에 할 수 있어요.
              </span>
            </>
          )}
        </Bubble>

        {chat.messages.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void chat.send(q)}
                className="border-border hover:bg-surface rounded-full border px-3 py-1.5 text-xs"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {chat.messages.map((m) => (
          <MessageView key={m.id} message={m} chat={chat} />
        ))}
      </div>

      <form
        onSubmit={submit}
        className="border-border flex items-end gap-2 border-t px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor="assistant-input" className="sr-only">
          질문 입력
        </label>
        <textarea
          id="assistant-input"
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={CHAT_MESSAGE_MAX}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onInputKeyDown}
          placeholder="궁금한 걸 물어보세요"
          className="border-border bg-surface placeholder:text-sub focus:border-accent max-h-28 min-h-10 flex-1 resize-none rounded-xl border px-3 py-2 text-sm outline-none"
        />
        {chat.streaming ? (
          <IconButton icon="close" label="답변 멈추기" onClick={chat.stop} />
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="보내기"
            className="bg-accent text-on-accent inline-flex size-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Icon name="send" size={18} />
          </button>
        )}
      </form>
    </section>
  );
}

function Bubble({
  role,
  error,
  children,
}: {
  role: ChatMessage["role"];
  error?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex", role === "user" && "justify-end")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 whitespace-pre-line",
          role === "user" ? "bg-accent text-on-accent rounded-br-md" : "bg-surface rounded-bl-md",
          error && "text-danger",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function MessageView({
  message: m,
  chat,
}: {
  message: ChatMessage;
  chat: ReturnType<typeof useAssistantChat>;
}) {
  if (m.role === "user") return <Bubble role="user">{m.text}</Bubble>;

  return (
    <div className="space-y-2">
      {(m.text || m.streaming) && (
        <Bubble role="assistant" error={m.error}>
          {m.text ||
            (m.status ? (
              <span className="text-sub">{m.status}…</span>
            ) : (
              <span className="text-sub" aria-label="답변을 만드는 중">
                ···
              </span>
            ))}
        </Bubble>
      )}
      {m.action && <ActionCard message={m} chat={chat} />}
    </div>
  );
}

const ACTION_LABEL = {
  CREATE_RESERVATION: { title: "예약 확인", confirm: "예약 확정" },
  CANCEL_RESERVATION: { title: "취소 확인", confirm: "취소 확정" },
} as const;

function ActionCard({
  message,
  chat,
}: {
  message: ChatMessage;
  chat: ReturnType<typeof useAssistantChat>;
}) {
  const action = message.action!;
  const label = ACTION_LABEL[action.actionType] ?? { title: "작업 확인", confirm: "확정" };
  const waiting = action.state === "waiting" || action.state === "confirming";

  return (
    <div className="border-border max-w-[85%] rounded-2xl border p-3.5 text-sm">
      <p className="text-accent text-xs font-semibold">{label.title}</p>
      <p className="mt-1 font-semibold">{action.summary}</p>
      <p className="text-sub mt-1 text-xs leading-5">{action.instruction}</p>
      {waiting ? (
        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            className="flex-1"
            disabled={action.state === "confirming"}
            onClick={() => void chat.confirm(message.id, action.confirmationToken)}
          >
            {action.state === "confirming" ? "처리하는 중…" : label.confirm}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={action.state === "confirming"}
            onClick={() => chat.cancelAction(message.id)}
          >
            그만두기
          </Button>
        </div>
      ) : (
        <div className="mt-3 text-xs font-semibold">
          <p
            role={action.state === "failed" ? "alert" : undefined}
            className={cn(
              "flex items-start gap-1",
              action.state === "done" && "text-accent",
              action.state === "failed" && "text-danger",
              action.state === "canceled" && "text-sub",
            )}
          >
            {action.state === "done" && <Icon name="check" size={14} className="mt-px shrink-0" />}
            {action.result}
          </p>
          {action.state === "done" && (
            <Link
              href="/mypage/reservations"
              className="text-sub hover:text-text mt-2 inline-flex items-center underline"
            >
              예약 현황 보기
              <Icon name="chevronRight" size={14} />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
