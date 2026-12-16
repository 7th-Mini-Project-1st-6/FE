import type { NextRequest } from "next/server";
import { isValidDateString } from "@/lib/date";
import { getRoomAvailability } from "@/features/rooms/server/room-repository";

/** GET /api/rooms/:id/availability?date=YYYY-MM-DD — 하루 30분 칸별 예약 가능 여부 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/rooms/[id]/availability">) {
  const { id } = await ctx.params;
  const date = request.nextUrl.searchParams.get("date");
  if (!date || !isValidDateString(date)) {
    return Response.json({ message: "날짜를 YYYY-MM-DD 형식으로 보내 주세요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
  const result = await getRoomAvailability(id, date);
  if (!result) return Response.json({ message: "공간을 찾을 수 없어요." }, { status: 404 });
  return Response.json(result);
}
