import type { NextRequest } from "next/server";
import { parseFilters } from "@/features/rooms/lib/filters";
import { searchRooms } from "@/features/rooms/server/room-repository";
import { parsePageSize } from "@/lib/page-size";

/**
 * GET /api/rooms
 * 쿼리: q, region, date, start, end, people (메인 URL과 같음) + cursor, size
 * seed는 목업 전용: 무작위 순서를 페이지 사이에 고정한다 (실제 API에는 없음)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const seed = Number(params.get("seed"));

  // 목업 모드에서 로딩 화면을 확인할 수 있게 약간 늦춘다
  await new Promise((resolve) => setTimeout(resolve, 400));

  const result = await searchRooms(parseFilters(params), {
    cursor: params.get("cursor"),
    seed: Number.isInteger(seed) && seed > 0 ? seed : null,
    size: parsePageSize(params.get("size")),
  });
  return Response.json(result);
}
