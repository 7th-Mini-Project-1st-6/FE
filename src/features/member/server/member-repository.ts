import "server-only";
//import { mockUser } from "@/mocks/user";
import { getSession } from "@/lib/session";
import { findUserById, toCurrentUser, updateStoredUser } from "@/lib/users";
import type { CurrentUser, UpdateMeInput } from "../types";
import { creditOf } from "./credit-store";
import { isProActive, proPeriodOf } from "./pro-store";

/**
 * 크레딧 잔액 · Pro 기간을 붙인다 (백엔드 회원 응답과 같은 필드).
 * Pro 기간이 지났으면 여기서 Basic 으로 돌린다. 마지막 이용 기간은 그대로 둔다
 */
function withWallet(user: CurrentUser, now = new Date()): CurrentUser {
  const period = proPeriodOf(user.id);
  const proActive = isProActive(period, now);
  if (!proActive && user.grade === "PRO") {
    user = updateStoredUser(user.id, { grade: "BASIC" }) ?? user;
  }
  return {
    ...user,
    creditBalance: creditOf(user.id),
    proStartedAt: period?.proStartedAt ?? null,
    proExpiresAt: period?.proExpiresAt ?? null,
    proActive,
  };
}

/**
 * 로그인한 회원 정보 (서버 전용).
 * TODO(백엔드·로그인 담당): 지금은 서버 메모리에 목업 1명을 두고 수정한다.
 * 서버를 다시 켜면 처음 값으로 돌아간다. 인증이 붙으면 세션의 회원을 DB에서 읽도록 바꾼다.
 */
/*const store = globalThis as unknown as { __meetroomMe?: CurrentUser };

function current(): CurrentUser {
  // 개발 중 목업에 필드가 추가돼도 반영되도록 기본값 위에 덮어쓴다
  store.__meetroomMe = { ...mockUser, ...store.__meetroomMe };
  return store.__meetroomMe;
}*/

export async function getMe(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;

  const user = findUserById(session.userId);
  if (!user) return null;

  return withWallet(toCurrentUser(user));
}

export async function updateMe(input: UpdateMeInput): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;

  const updated = updateStoredUser(session.userId, input);
  return updated && withWallet(updated);
}
