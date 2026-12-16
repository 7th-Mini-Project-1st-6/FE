import { requireLogin } from "@/features/member/server/require-login";
import { cancelMyReservation } from "@/features/reservations/server/reservation-repository";

/** PATCH /api/reservations/:id/cancel — 취소 · 환불 규정에 따라 예약 취소 */
export async function PATCH(_request: Request, ctx: RouteContext<"/api/reservations/[id]/cancel">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  const result = await cancelMyReservation(id);
  if (!result) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  if (!result.ok) return Response.json({ message: result.message }, { status: 409 });
  return Response.json(result.reservation);
}
