/**
 * BASIC: 일반 회원. 필요할 때마다 단기(시간 단위) 예약
 * PRO: 입주 회원. 한 달 이상 월 단위로 예약해 계속 사용
 */
export type MemberGrade = "BASIC" | "PRO";

export const GRADE_LABEL: Record<MemberGrade, string> = {
  BASIC: "일반 회원",
  PRO: "입주 회원",
};

export const GRADE_DESCRIPTION: Record<MemberGrade, string> = {
  BASIC: "필요할 때 시간 단위로 예약",
  PRO: "월 단위로 예약해 계속 사용",
};

export type CurrentUser = {
  id: string;
  nickname: string;
  profileImageUrl: string | null;
  grade: MemberGrade;
  creditBalance: number;
  noShowCount: number;
  /** 이용 정지 만료일(ISO). 정지 상태가 아니면 null */
  suspendedUntil: string | null;
};
