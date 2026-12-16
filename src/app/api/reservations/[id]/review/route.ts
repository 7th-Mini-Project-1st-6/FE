import { requireLogin } from "@/features/member/server/require-login";
import { writeReview } from "@/features/reservations/server/reservation-repository";
import { validateReview, type ReviewInput } from "@/features/reservations/types";

/** POST /api/reservations/:id/review — 이용 완료 예약에 후기 쓰기 { rating, content } */
export async function POST(request: Request, ctx: RouteContext<"/api/reservations/[id]/review">) {
  const unauthorized = await requireLogin();
  if (unauthorized) return unauthorized;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as Partial<ReviewInput> | null;
  const invalid = validateReview(body ?? {});
  if (invalid) return Response.json({ message: invalid }, { status: 400 });
  await new Promise((resolve) => setTimeout(resolve, 400));
  const result = await writeReview(id, body as ReviewInput);
  if (!result) return Response.json({ message: "예약을 찾을 수 없어요." }, { status: 404 });
  if (!result.ok) return Response.json({ message: result.message }, { status: 409 });
  return Response.json(result.reservation, { status: 201 });
}
