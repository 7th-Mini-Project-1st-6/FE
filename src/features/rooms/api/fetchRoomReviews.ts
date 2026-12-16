import type { RoomReviewListResponse } from "../types";

export async function fetchRoomReviews(
  roomId: string,
  cursor: string | null,
): Promise<RoomReviewListResponse> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/reviews?${params}`);
  if (!res.ok) throw new Error(`후기를 불러오지 못했어요 (${res.status})`);
  return res.json();
}
