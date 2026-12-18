import { requireLogin } from "@/features/member/server/require-login";
import { createReservation } from "@/features/reservations/server/reservation-repository";
import type { ReservationInput } from "@/features/reservations/types";

/**
 * POST /api/reservations — 예약 등록 (장비 대여 포함)
 * 본문: { roomId, date, start, end, people, equipments: [{ equipmentId, quantity }] }
 * 유료 예약은 결제 대기로 만들어진다. POST /api/reservations/:id/payment 로 크레딧 결제해야 확정된다.
 */
export async function POST(request: Request) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const body = (await request.json().catch(() => null)) as Partial<ReservationInput> | null;
  if (
    !body ||
    typeof body.roomId !== "string" ||
    typeof body.date !== "string" ||
    typeof body.start !== "string" ||
    typeof body.end !== "string" ||
    typeof body.people !== "number" ||
    (body.equipments !== undefined && !Array.isArray(body.equipments))
  ) {
    return Response.json({ message: "예약 내용을 다시 확인해 주세요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 600));
  const result = await createReservation({
    ...body,
    equipments: body.equipments ?? [],
  } as ReservationInput);
  if (!result.ok) return Response.json({ message: result.message }, { status: result.status });
  return Response.json(result.reservation, { status: 201 });
}
