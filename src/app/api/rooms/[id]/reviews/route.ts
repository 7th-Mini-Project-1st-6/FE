import type { NextRequest } from "next/server";
import { getRoomReviews } from "@/features/rooms/server/room-repository";
import { parsePageSize } from "@/lib/page-size";

/** GET /api/rooms/:id/reviews?cursor=&size= — 공간 후기 (기본 5개씩) */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/rooms/[id]/reviews">) {
  const { id } = await ctx.params;
  await new Promise((resolve) => setTimeout(resolve, 300));
  const params = request.nextUrl.searchParams;
  const result = await getRoomReviews(id, params.get("cursor"), parsePageSize(params.get("size")));
  if (!result) return Response.json({ message: "공간을 찾을 수 없어요." }, { status: 404 });
  return Response.json(result);
}
