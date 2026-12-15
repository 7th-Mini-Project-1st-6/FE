import type { NextRequest } from "next/server";
import { getRoomReviews } from "@/features/rooms/server/room-repository";

/** GET /api/rooms/:id/reviews?cursor= — 공간 후기 (5개씩) */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/rooms/[id]/reviews">) {
  const { id } = await ctx.params;
  await new Promise((resolve) => setTimeout(resolve, 300));
  const result = await getRoomReviews(id, request.nextUrl.searchParams.get("cursor"));
  if (!result) return Response.json({ message: "공간을 찾을 수 없어요." }, { status: 404 });
  return Response.json(result);
}
