import { getMe } from "@/features/member/server/member-repository";
import { isProActive, proPeriodOf, startPro } from "@/features/member/server/pro-store";
import { updateStoredUser } from "@/lib/users";

/**
 * PATCH /api/members/me/grade — 등급 변경 (목업, 백엔드와 같은 규칙). body { grade: "PRO" | "BASIC" }
 * - PRO: 99,000크레딧을 빼고 신청한 날 포함 30일 동안 Pro. 크레딧이 모자라거나 이미 이용 중이면 409
 * - BASIC: Pro 이용 중이면 200 이지만 만료일까지 Pro 를 유지하고 이용료는 돌려주지 않는다
 * 응답은 바뀐 회원 정보 (grade, creditBalance, proStartedAt, proExpiresAt, proActive)
 */
export async function PATCH(request: Request) {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { grade?: unknown } | null;
  const grade = body?.grade;
  if (grade !== "PRO" && grade !== "BASIC") {
    return Response.json({ message: "알 수 없는 회원 등급이에요." }, { status: 400 });
  }
  if (grade === "PRO") {
    const result = startPro(me.id);
    if (!result.ok) return Response.json({ message: result.message }, { status: result.status });
    updateStoredUser(me.id, { grade: "PRO" });
  } else if (!isProActive(proPeriodOf(me.id))) {
    updateStoredUser(me.id, { grade: "BASIC" });
  }
  return Response.json(await getMe());
}
