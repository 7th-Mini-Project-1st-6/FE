import "server-only";
import { getMe } from "./member-repository";

/** 로그인하지 않았으면 401 응답, 로그인했으면 null (API 라우트 맨 앞에서 쓴다) */
export async function requireLogin(): Promise<Response | null> {
  if (await getMe()) return null;
  return Response.json({ message: "로그인이 필요해요." }, { status: 401 });
}
