import type { RoomType } from "../types";

/**
 * 공간 목업 사진 (public/rooms). 백엔드에 사진이 없어 종류 · 인원으로 고른다.
 * TODO(백엔드): 공간 사진 URL이 생기면 그 값을 먼저 쓴다.
 */
export function mockRoomImage(type: RoomType, capacity: number): string {
  if (type === "SEAT") return "/rooms/seat.jpg";
  if (capacity <= 6) return "/rooms/small.jpg";
  if (capacity <= 10) return "/rooms/medium.jpg";
  return "/rooms/large.jpg";
}
