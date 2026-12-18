import "server-only";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";

const DEFAULT_BACKEND_URL = "http://localhost:8080";
const JWT_COOKIE_NAMES = ["access_token", "accessToken", "token", "jwt", "auth_token"] as const;

export function getAiBackendBaseUrl(): string {
  const raw =
    process.env.AI_BACKEND_URL ||
    process.env.BACKEND_ORIGIN ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    DEFAULT_BACKEND_URL;
  return raw.replace(/\/+$/, "");
}

function toBearerHeader(rawToken: string): string {
  const trimmed = rawToken.trim();
  return /^Bearer\s+/i.test(trimmed) ? trimmed : `Bearer ${trimmed}`;
}

/**
 * Spring Boot AI 백엔드(/api/v1/ai/**)로 전달할 인증 헤더를 구성한다.
 * - 요청에 Authorization 헤더가 있으면 그대로 전달한다.
 * - 없으면 JWT 쿠키(access_token 등)에서 토큰을 읽어 Authorization: Bearer 로 전달한다.
 * - 숫자형 사용자 ID(세션 또는 X-User-Id 헤더)가 있으면 X-User-Id로 함께 전달한다.
 */
export async function buildAiBackendAuthHeaders(request: Request): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};

  const incomingAuth = request.headers.get("authorization");
  if (incomingAuth?.trim()) {
    headers.Authorization = incomingAuth.trim();
  } else {
    const cookieStore = await cookies();
    for (const name of JWT_COOKIE_NAMES) {
      const value = cookieStore.get(name)?.value;
      if (value?.trim()) {
        headers.Authorization = toBearerHeader(value);
        break;
      }
    }
  }

  const incomingUserId = request.headers.get("x-user-id")?.trim();
  if (incomingUserId && /^\d+$/.test(incomingUserId)) {
    headers["X-User-Id"] = incomingUserId;
  } else if (!headers.Authorization) {
    const session = await getSession();
    if (session?.userId && /^\d+$/.test(session.userId)) {
      headers["X-User-Id"] = session.userId;
    }
  }

  return headers;
}
