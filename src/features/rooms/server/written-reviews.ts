import "server-only";
import type { RoomReview } from "../types";

/**
 * 회원이 예약 현황에서 쓴 후기 (서버 전용).
 * TODO(백엔드): 지금은 서버 메모리에만 둔다. 서버를 다시 켜면 사라진다.
 */
const store = globalThis as unknown as { __meetroomWrittenReviews?: Map<string, RoomReview[]> };

function reviews() {
  store.__meetroomWrittenReviews ??= new Map();
  return store.__meetroomWrittenReviews;
}

export function addWrittenReview(roomId: string, review: RoomReview) {
  reviews().set(roomId, [review, ...(reviews().get(roomId) ?? [])]);
}

/** 그 공간에 쓴 후기, 최신순 */
export function listWrittenReviews(roomId: string): RoomReview[] {
  return reviews().get(roomId) ?? [];
}
