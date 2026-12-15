/**
 * BASIC: 일반 회원. 필요할 때마다 단기(시간 단위) 예약
 * PRO: 입주 회원. 한 달 이상 월 단위로 예약해 계속 사용
 */
export type MemberGrade = "BASIC" | "PRO";

export const MEMBER_GRADES: MemberGrade[] = ["BASIC", "PRO"];

export const GRADE_LABEL: Record<MemberGrade, string> = {
  BASIC: "일반 회원",
  PRO: "입주 회원",
};

export function isMemberGrade(value: unknown): value is MemberGrade {
  return value === "BASIC" || value === "PRO";
}

/** 노쇼 · 이용 정지 기준은 운영 정책(lib/policy)을 따른다 */
export { NO_SHOW_LIMIT, NO_SHOW_RESET_MONTHS, SUSPEND_DAYS } from "@/lib/policy";

export type CurrentUser = {
  id: string;
  email: string;
  /** 010-0000-0000 형식. 등록하지 않았으면 null */
  phone: string | null;
  nickname: string;
  profileImageUrl: string | null;
  grade: MemberGrade;
  creditBalance: number;
  noShowCount: number;
  /** 이용 정지 만료일(ISO). 정지 상태가 아니면 null */
  suspendedUntil: string | null;
};

/** 노쇼 누적으로 신규 예약이 제한된 상태인지 */
export function isSuspended(user: Pick<CurrentUser, "suspendedUntil">, now = new Date()) {
  return !!user.suspendedUntil && new Date(user.suspendedUntil) > now;
}

/** PATCH /api/me 로 바꿀 수 있는 값 */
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
