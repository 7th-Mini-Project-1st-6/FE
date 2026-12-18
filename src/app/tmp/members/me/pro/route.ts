import { getMe } from "@/features/member/server/member-repository";
import { startPro } from "@/features/member/server/pro-store";
import { updateStoredUser } from "@/lib/users";

/**
 * POST /api/members/me/pro — Pro 신청 (목업, 운영 정책 v2.1)
 * 99,000크레딧을 빼고 30일 동안 Pro. 이미 Pro 이거나 크레딧이 모자라면 409.
 * 응답은 바뀐 회원 정보 (grade PRO, proUntil, creditBalance)
 */
export async function POST() {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  const result = startPro(me.id, me.grade === "PRO");
  if (!result.ok) return Response.json({ message: result.message }, { status: result.status });
  updateStoredUser(me.id, { grade: "PRO" });
  return Response.json(await getMe());
}
