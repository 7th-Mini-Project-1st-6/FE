import { requireLogin } from "@/features/member/server/require-login";
import { listPayments } from "@/features/reservations/server/reservation-repository";

/** GET /api/reservations/:id/payments — 내 예약의 결제 내역 (결제 · 환불) */
export async function GET(_request: Request, ctx: RouteContext<"/api/reservations/[id]/payments">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  const payments = await listPayments(id);
  if (!payments) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  return Response.json(payments);
}
