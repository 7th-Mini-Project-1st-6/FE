import { getMe, updateMe } from "@/features/member/server/member-repository";
import { validateNickname, type UpdateMeInput } from "@/features/member/types";

const MAX_IMAGE_LENGTH = 3_000_000; // data URL 기준 약 2MB

/** GET /api/members/me — 로그인한 회원 정보. 비로그인이면 401 */
export async function GET() {
  const me = await getMe();
  if (!me) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  return Response.json(me);
}

/**
 * PATCH /api/members/me — 닉네임 · 프로필 이미지 수정
 * 등급은 PATCH /api/members/me/grade 로 바꾼다 (Pro 이용권 구매)
 */
export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ message: "요청 형식이 올바르지 않아요." }, { status: 400 });

  const input: UpdateMeInput = {};

  if (body.nickname !== undefined) {
    const nickname = String(body.nickname);
    const error = validateNickname(nickname);
    if (error) return Response.json({ message: error }, { status: 400 });
    input.nickname = nickname.trim();
  }

  if (body.profileImageUrl !== undefined) {
    const url = body.profileImageUrl;
    const ok =
      url === null ||
      (typeof url === "string" && url.startsWith("data:image/") && url.length <= MAX_IMAGE_LENGTH);
    if (!ok) return Response.json({ message: "이미지는 2MB 이하로 올려 주세요." }, { status: 400 });
    input.profileImageUrl = url as string | null;
  }

  const updated = await updateMe(input);
  if (!updated) return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
  return Response.json(updated);
}
