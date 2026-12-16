import { getRoomDetail } from "@/features/rooms/server/room-repository";

/** GET /api/rooms/:id — 공간 상세 */
export async function GET(_request: Request, ctx: RouteContext<"/api/rooms/[id]">) {
  const { id } = await ctx.params;
  const room = await getRoomDetail(id);
  if (!room) return Response.json({ message: "공간을 찾을 수 없어요." }, { status: 404 });
  return Response.json(room);
}
