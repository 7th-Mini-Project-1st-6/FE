import { requireLogin } from "@/features/member/server/require-login";
import type { NextRequest } from "next/server";
import { listMyReservations } from "@/features/reservations/server/reservation-repository";
import { isReservationTab } from "@/features/reservations/types";
import { parsePageSize } from "@/lib/page-size";

/** GET /api/reservations/me?status=upcoming|past|canceled&cursor=&size= — 내 예약 목록 */
export async function GET(request: NextRequest) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  if (!isReservationTab(status)) {
    return Response.json({ message: "알 수 없는 목록이에요." }, { status: 400 });
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
  return Response.json(
    await listMyReservations(status, params.get("cursor"), parsePageSize(params.get("size"))),
  );
}
