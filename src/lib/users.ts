import bcrypt from "bcryptjs";
import type { CurrentUser, UpdateMeInput } from "@/features/member/types";

export interface StoredUser extends CurrentUser {
  username: string;
  passwordHash: string;
  name: string;
  createdAt: string;
}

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
      error: `지원하지 않는 이메일 도메인(${domain})입니다. gmail.com, naver.com 등을 입력해 주세요.`,
    };
  }

  return { valid: true };
}

const globalForUsers = globalThis as typeof globalThis & {
  __meetroomUsers?: StoredUser[];
};

const users = globalForUsers.__meetroomUsers ?? [];
if (!globalForUsers.__meetroomUsers) {
  globalForUsers.__meetroomUsers = users;
}

export function toCurrentUser(user: StoredUser): CurrentUser {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    nickname: user.nickname,
    profileImageUrl: user.profileImageUrl,
    grade: user.grade,
    noShowCount: user.noShowCount,
    suspendedUntil: user.suspendedUntil,
  };
}

export function findUserByUsername(username: string): StoredUser | undefined {
  return users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );
}

export function findUserByEmail(email: string): StoredUser | undefined {
  return users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );
}

export function findUserById(id: string): StoredUser | undefined {
  return users.find((u) => u.id === id);
}

export async function createUser(input: {
  username: string;
  password: string;
  name: string;
  email: string;
}): Promise<{ ok: true; user: StoredUser } | { ok: false; error: string }> {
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
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username,
    passwordHash,
    name,
    nickname: name, // 가입 시 입력한 이름을 기본 닉네임으로 사용 (마이페이지에서 수정 가능)
    email,
    phone: null,
    profileImageUrl: null,
    grade: "BASIC",
    noShowCount: 0,
    suspendedUntil: null,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  return { ok: true, user: newUser };
}

export async function verifyUserCredentials(
  username: string,
  password: string
): Promise<StoredUser | null> {
  const user = findUserByUsername(username);
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return null;

  return user;
}

export function updateStoredUser(
  userId: string,
  input: UpdateMeInput
): CurrentUser | null {
  const user = findUserById(userId);
  if (!user) return null;
  Object.assign(user, input);
  return toCurrentUser(user);
}