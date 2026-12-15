import { mockUser } from "@/mocks/user";
import type { CurrentUser } from "../types";

/**
 * 로그인한 사용자 정보.
 * TODO(백엔드): 인증 API가 생기면 useQuery로 교체. 비로그인이면 null을 돌려준다.
 */
export function useCurrentUser(): CurrentUser | null {
  return mockUser;
}
