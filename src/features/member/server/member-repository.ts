import "server-only";
import { mockUser } from "@/mocks/user";
import type { CurrentUser, UpdateMeInput } from "../types";

/**
 * 로그인한 회원 정보 (서버 전용).
 * TODO(백엔드·로그인 담당): 지금은 서버 메모리에 목업 1명을 두고 수정한다.
 * 서버를 다시 켜면 처음 값으로 돌아간다. 인증이 붙으면 세션의 회원을 DB에서 읽도록 바꾼다.
 */
const store = globalThis as unknown as { __meetroomMe?: CurrentUser };

function current(): CurrentUser {
  // 개발 중 목업에 필드가 추가돼도 반영되도록 기본값 위에 덮어쓴다
  store.__meetroomMe = { ...mockUser, ...store.__meetroomMe };
  return store.__meetroomMe;
}

export async function getMe(): Promise<CurrentUser | null> {
  return current();
}

export async function updateMe(input: UpdateMeInput): Promise<CurrentUser> {
  const next = { ...current(), ...input };
  store.__meetroomMe = next;
  return next;
}
