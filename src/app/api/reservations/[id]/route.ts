import { requireLogin } from "@/features/member/server/require-login";
import { getMyReservation } from "@/features/reservations/server/reservation-repository";

/** GET /api/reservations/:id — 내 예약 한 건 (예약 완료 화면) */
export async function GET(_request: Request, ctx: RouteContext<"/api/reservations/[id]">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  await new Promise((resolve) => setTimeout(resolve, 250));
  const reservation = await getMyReservation(id);
  if (!reservation) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  return Response.json(reservation);
}
