import { requireLogin } from "@/features/member/server/require-login";
import {
  cancelMyReservation,
  getMyReservation,
  updateReservation,
} from "@/features/reservations/server/reservation-repository";
import type { ReservationUpdateInput } from "@/features/reservations/types";

/** GET /api/reservations/:id — 내 예약 한 건 (예약 완료 화면) */
export async function GET(_request: Request, ctx: RouteContext<"/tmp/reservations/[id]">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  await new Promise((resolve) => setTimeout(resolve, 250));
  const reservation = await getMyReservation(id);
  if (!reservation) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  return Response.json(reservation);
}

/**
 * PATCH /api/reservations/:id — 예약 변경
 * 본문: { date, start, end, people, equipments: [{ equipmentId, quantity }] } (같은 회의실 안에서)
 * 시작 전 확정 예약만, 결제 금액이 그대로일 때만 바꿀 수 있다. 다르면 409
 */
export async function PATCH(request: Request, ctx: RouteContext<"/tmp/reservations/[id]">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as Partial<ReservationUpdateInput> | null;
  if (
    !body ||
    typeof body.date !== "string" ||
    typeof body.start !== "string" ||
    typeof body.end !== "string" ||
    typeof body.people !== "number" ||
    (body.equipments !== undefined && !Array.isArray(body.equipments))
  ) {
    return Response.json({ message: "변경 내용을 다시 확인해 주세요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
  const result = await updateReservation(id, {
    ...body,
    equipments: body.equipments ?? [],
  } as ReservationUpdateInput);
  if (!result.ok) return Response.json({ message: result.message }, { status: result.status });
  return Response.json(result.reservation);
}

/**
 * DELETE /api/reservations/:id — 예약 취소 (백엔드와 같음)
 * 시작 24시간 전까지는 결제한 크레딧을 모두 돌려준다. 성공하면 204 (본문 없음)
 */
export async function DELETE(_request: Request, ctx: RouteContext<"/tmp/reservations/[id]">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  const result = await cancelMyReservation(id);
  if (!result) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  if (!result.ok) return Response.json({ message: result.message }, { status: 409 });
  return new Response(null, { status: 204 });
}
