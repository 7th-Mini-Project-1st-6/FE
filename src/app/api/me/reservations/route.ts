import type { NextRequest } from "next/server";
import { listMyReservations } from "@/features/reservations/server/reservation-repository";
import { isReservationTab } from "@/features/reservations/types";

/** GET /api/me/reservations?tab=upcoming|past|canceled&cursor= — 내 예약 목록 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tab = params.get("tab");
  if (!isReservationTab(tab)) {
    return Response.json({ message: "알 수 없는 목록이에요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
  return Response.json(await listMyReservations(tab, params.get("cursor")));
}
