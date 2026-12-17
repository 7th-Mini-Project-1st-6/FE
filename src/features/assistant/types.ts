/**
 * AI 상담 챗봇 (백엔드 feat/connect-ai-backend 의 /api/v1/ai/** 와 같은 모양).
 * 서비스 전체 운영 정책 · 내 예약 · 빈 공간을 묻고, 예약 · 취소는 확인 카드에서 확정한다.
 */

/** POST /api/v1/ai/chat/stream 본문 */
export type ChatRequest = {
  conversationId: string;
  message: string;
};

/** action_required 이벤트: 확정 버튼을 눌러야 실행되는 예약 · 취소 */
export type PreparedAction = {
  confirmationToken: string;
  /** 백엔드 feat/connect-ai-backend 의 ActionType 과 같은 이름 */
  actionType: "CREATE_BOOKING" | "CANCEL_BOOKING";
  summary: string;
  instruction: string;
};

/** 스트림 이벤트 순서: status → token(반복) → action_required(선택) → done | error */
export type ChatStreamEvent =
  | { event: "status"; data: { stage: string; message: string } }
  | { event: "token"; data: { delta: string } }
  | { event: "action_required"; data: PreparedAction }
  | { event: "done"; data: { requestId: string } }
  | { event: "error"; data: { errorCode: string; message: string } };

/** POST /api/v1/ai/actions/{token}/confirm 응답 */
export type ConfirmResult =
  | { success: true; message: string; reservationId?: string | number | null }
  | { success: false; errorCode: string; message: string };

export const CHAT_MESSAGE_MAX = 1000;

export const SUGGESTED_QUESTIONS = [
  "취소하면 환불돼요?",
  "내 예약 보여 줘",
  "내일 오후 2시에 빈 회의실 있어?",
  "노쇼하면 어떻게 돼요?",
];
