import { EmptyState } from "@/components/ui";

/**
 * AI 문의 탭.
 * TODO(AI 담당): 공간 관리자가 등록한 이용 수칙 · 규정 · 장비 매뉴얼로 답하는 RAG 챗봇을 연결한다.
 * 이 컴포넌트를 채팅 화면으로 바꾸면 되고, roomId로 해당 공간 문서만 걸러 검색하면 된다.
 */
export function RoomChatTab({ roomId }: { roomId: string }) {
  return (
    <div data-room-id={roomId}>
      <EmptyState
        icon="search"
        title="AI 문의는 준비 중이에요"
        description="이용 수칙, 환불 규정, 장비 연결 방법을 AI에게 물어볼 수 있게 될 예정이에요."
      />
    </div>
  );
}
