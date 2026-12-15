import bcrypt from "bcryptjs";

export type MembershipTier = "BRONZE" | "SILVER" | "GOLD";

export interface SpaceReservation {
  id: string;
  spaceName: string;
  date: string;
  timeSlot: string;
  usedCredits: number;
  status: "예약 확정" | "이용 완료" | "취소됨";
}

export interface PenaltyRecord {
  id: string;
  reason: string;
  date: string;
  deductedCredits: number;
  status: "적용 중" | "소명 완료";
}

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  email: string;
  credits: number;
  tier: MembershipTier;
  reservations: SpaceReservation[];
  penalties: PenaltyRecord[];
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, "passwordHash">;

// 허용할 대표 이메일 도메인 목록 (필요 시 사내 도메인 등 추가 가능)
const ALLOWED_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "naver.com",
  "daum.net",
  "hanmail.net",
  "kakao.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
]);

export function validateEmailAddress(email: string): {
  valid: boolean;
  error?: string;
} {
  const normalized = email.trim().toLowerCase();

  // 기본 이메일 형식 검사: 로컬파트@도메인.최상위도메인
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!emailRegex.test(normalized)) {
    return {
      valid: false,
      error: "올바른 이메일 형식(예: name@gmail.com, name@naver.com)으로 입력해 주세요.",
    };
  }

  const domain = normalized.split("@")[1];
  if (!ALLOWED_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: `지원하지 않는 이메일 도메인입니다(${domain}). gmail.com, naver.com 등 정상 도메인을 입력해 주세요.`,
    };
  }

  return { valid: true };
}

const globalForUsers = globalThis as typeof globalThis & {
  __localUsers?: UserRecord[];
};

const users = globalForUsers.__localUsers ?? [];
if (!globalForUsers.__localUsers) {
  globalForUsers.__localUsers = users;
}

export function findUserByUsername(username: string): UserRecord | undefined {
  return users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );
}

export function findUserByEmail(email: string): UserRecord | undefined {
  return users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );
}

export function findUserById(id: string): UserRecord | undefined {
  return users.find((u) => u.id === id);
}

export async function createUser(input: {
  username: string;
  password: string;
  name: string;
  email: string;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  const username = input.username.trim();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  const emailCheck = validateEmailAddress(email);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error || "이메일이 올바르지 않습니다." };
  }

  if (findUserByUsername(username)) {
    return { ok: false, error: "이미 사용 중인 아이디입니다." };
  }
  if (findUserByEmail(email)) {
    return { ok: false, error: "이미 가입된 이메일입니다." };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  // 신규 가입자 기본 프로필 및 초기 공간 대여 데이터
  const newUser: UserRecord = {
    id: crypto.randomUUID(),
    username,
    passwordHash,
    name,
    email,
    credits: 100,
    tier: "BRONZE",
    reservations: [
      {
        id: "res-101",
        spaceName: "포커스 미팅룸 A (4인)",
        date: "2026-12-18",
        timeSlot: "14:00 - 16:00",
        usedCredits: 20,
        status: "예약 확정",
      },
    ],
    penalties: [],
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  const { passwordHash: _, ...publicUser } = newUser;
  return { ok: true, user: publicUser };
}

export async function verifyUserCredentials(
  username: string,
  password: string
): Promise<PublicUser | null> {
  const user = findUserByUsername(username);
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return null;

  const { passwordHash: _, ...publicUser } = user;
  return publicUser;
}