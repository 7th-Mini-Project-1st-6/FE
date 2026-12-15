import type { CurrentUser } from "@/features/member/types";

export const mockUser: CurrentUser = {
  id: "user-1",
  email: "member@example.com",
  phone: "010-1234-5678",
  nickname: "회의왕",
  profileImageUrl: null,
  grade: "BASIC",
  creditBalance: 1200,
  noShowCount: 1,
  suspendedUntil: null,
};
