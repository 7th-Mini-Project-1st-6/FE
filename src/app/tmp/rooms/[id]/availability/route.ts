import type { NextRequest } from "next/server";
import { isValidDateString } from "@/lib/date";
import { getRoomAvailability } from "@/features/rooms/server/room-repository";

/**
 * GET /api/rooms/:id/availability?date=YYYY-MM-DD — 하루 30분 칸별 예약 가능 여부
 * excludeReservationId: 예약 변경 중인 내 예약. 그 예약이 쓰던 칸 · 장비는 빈 것으로 본다
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/tmp/rooms/[id]/availability">) {
  const { id } = await ctx.params;
  const date = request.nextUrl.searchParams.get("date");
  if (!date || !isValidDateString(date)) {
    return Response.json({ message: "날짜를 YYYY-MM-DD 형식으로 보내 주세요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
  const exclude = request.nextUrl.searchParams.get("excludeReservationId") ?? undefined;
  const result = await getRoomAvailability(id, date, exclude);
  if (!result) return Response.json({ message: "공간을 찾을 수 없어요." }, { status: 404 });
  return Response.json(result);
}
