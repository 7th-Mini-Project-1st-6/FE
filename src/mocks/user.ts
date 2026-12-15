import type { CurrentUser } from "@/features/member/types";

export const mockUser: CurrentUser = {
  id: "user-1",
  nickname: "회의왕",
  profileImageUrl: null,
  grade: "BASIC",
  creditBalance: 1200,
  noShowCount: 0,
  suspendedUntil: null,
};
