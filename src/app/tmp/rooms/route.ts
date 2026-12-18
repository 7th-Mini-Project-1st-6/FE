import type { NextRequest } from "next/server";
import { parseFilters } from "@/features/rooms/lib/filters";
import { searchRooms } from "@/features/rooms/server/room-repository";
import { parsePageSize } from "@/lib/page-size";

/**
 * GET /api/rooms
 * 쿼리: q, date, start, end, people (메인 URL과 같음) + cursor, size
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  // 목업 모드에서 로딩 화면을 확인할 수 있게 약간 늦춘다
  await new Promise((resolve) => setTimeout(resolve, 400));

  const result = await searchRooms(parseFilters(params), {
    cursor: params.get("cursor"),
    size: parsePageSize(params.get("size")),
  });
  return Response.json(result);
}
