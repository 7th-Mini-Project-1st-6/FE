import { requireLogin } from "@/features/member/server/require-login";
import { payReservation } from "@/features/reservations/server/reservation-repository";

/**
 * POST /api/reservations/:id/payment — 결제 대기 예약을 크레딧으로 결제하고 확정한다
 * (백엔드 feat/reservation-payment 와 같은 경로). 응답은 결제 기록(Payment)이고
 * 예약이 아니다. 크레딧이 모자라면 409
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/reservations/[id]/payment">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  await new Promise((resolve) => setTimeout(resolve, 600));
  const result = await payReservation(id);
  if (!result.ok) return Response.json({ message: result.message }, { status: result.status });
  return Response.json(result.payment);
}
