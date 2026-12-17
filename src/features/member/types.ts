/**
 * BASIC: 일반 회원. 이용하는 공간 · 장비 요금을 결제한다
 * PRO: 입주 회원. 30일 99,000크레딧. 1인 좌석은 무료, 그 밖의 공간 · 공용 장비는 Basic과 같은 요금 (운영 정책 v2.1)
 */
export type MemberGrade = "BASIC" | "PRO";

export const MEMBER_GRADES: MemberGrade[] = ["BASIC", "PRO"];

export const GRADE_LABEL: Record<MemberGrade, string> = {
  BASIC: "Basic",
  PRO: "Pro",
};

export function isMemberGrade(value: unknown): value is MemberGrade {
  return value === "BASIC" || value === "PRO";
}

/** 노쇼 · 이용 정지 기준은 운영 정책(lib/policy)을 따른다 */
export { NO_SHOW_LIMIT, NO_SHOW_RESET_HOURS, SUSPEND_HOURS } from "@/lib/policy";

export type CurrentUser = {
  id: string;
  email: string;
  /** 010-0000-0000 형식. 등록하지 않았으면 null */
  phone: string | null;
  nickname: string;
  profileImageUrl: string | null;
  grade: MemberGrade;
  noShowCount: number;
  /** 이용 정지가 끝나는 시각(ISO). 정지 상태가 아니면 null. 정지 중 노쇼가 또 나면 168시간씩 늘어난다 */
  suspendedUntil: string | null;
  /**
   * 보유 크레딧. 결제하면 빠지고, 24시간 이상 전에 취소하면 돌아온다.
   * TODO(백엔드): GET /api/members/me 응답에 아직 없어 추가를 요청했다. 그 전까지는 없을 수 있다
   */
  creditBalance?: number;
  /**
   * Pro 가 끝나 Basic 으로 돌아가는 시각(ISO). Pro 를 신청하지 않았으면 null.
   * TODO(백엔드): 회원 정보에 아직 없어 추가를 요청할 것
   */
  proUntil?: string | null;
};

/** 노쇼 누적으로 신규 예약이 제한된 상태인지 */
export function isSuspended(user: Pick<CurrentUser, "suspendedUntil">, now = new Date()) {
  return !!user.suspendedUntil && new Date(user.suspendedUntil) > now;
}

/** PATCH /api/members/me 로 바꿀 수 있는 값 */
export type UpdateMeInput = Partial<Pick<CurrentUser, "nickname" | "profileImageUrl" | "grade">>;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;
const NICKNAME_RE = /^[가-힣a-zA-Z0-9_]+$/;

/** 닉네임 검사. 문제가 없으면 null, 있으면 안내 문구 (클라이언트·서버 공용) */
export function validateNickname(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
    return `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 입력해 주세요.`;
  }
  if (!NICKNAME_RE.test(trimmed)) return "한글, 영문, 숫자, 밑줄(_)만 쓸 수 있어요.";
  return null;
}
