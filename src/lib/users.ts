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

export function normalizeAndValidatePhone(rawPhone: string): {
  valid: boolean;
  phone?: string;
  error?: string;
} {
  const digits = rawPhone.replace(/\D/g, "");
  if (!/^01[016789]\d{7,8}$/.test(digits)) {
    return {
      valid: false,
      error: "올바른 휴대폰 번호(예: 010-1234-5678)를 입력해 주세요.",
    };
  }

  const formatted =
    digits.length === 11
      ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
      : `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;

  return { valid: true, phone: formatted };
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
  return users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
}

export function findUserByEmail(email: string): StoredUser | undefined {
  return users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

export function findUserById(id: string): StoredUser | undefined {
  return users.find((u) => u.id === id);
}

export function findUserByEmailAndPhone(
  email: string,
  formattedPhone: string
): StoredUser | undefined {
  const normalizedEmail = email.trim().toLowerCase();
  return users.find(
    (u) =>
      u.email.toLowerCase() === normalizedEmail &&
      (u.phone ?? "") === formattedPhone
  );
}

export async function createUser(input: {
  username: string;
  password: string;
  name: string;
  email: string;
  phone: string;
}): Promise<{ ok: true; user: StoredUser } | { ok: false; error: string }> {
  const username = input.username.trim();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  const emailCheck = validateEmailAddress(email);
  const phoneCheck = normalizeAndValidatePhone(input.phone);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error || "이메일이 올바르지 않습니다." };
  }

  if (!phoneCheck.valid || !phoneCheck.phone) {
    return { ok: false, error: phoneCheck.error || "전화번호가 올바르지 않습니다." };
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
    phone: phoneCheck.phone,
    profileImageUrl: null,
    grade: "BASIC",
    noShowCount: 0,
    suspendedUntil: null,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  return { ok: true, user: newUser };
}

export async function resetPasswordByEmailAndPhone(input: {
  email: string;
  phone: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const phoneCheck = normalizeAndValidatePhone(input.phone);
  if (!phoneCheck.valid || !phoneCheck.phone) {
    return {
      ok: false,
      error: phoneCheck.error || "올바른 전화번호를 입력해 주세요.",
    };
  }

  const user = findUserByEmailAndPhone(input.email, phoneCheck.phone);
  if (!user) {
    return {
      ok: false,
      error: "입력하신 이메일과 전화번호가 일치하는 계정을 찾을 수 없습니다.",
    };
  }

  user.passwordHash = await bcrypt.hash(input.newPassword, 10);
  return { ok: true };
}

export async function verifyUserCredentials(
  username: string,
  password: string,
): Promise<StoredUser | null> {
  const user = findUserByUsername(username);
  if (!user) return null;

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return null;

  return user;
}

export function updateStoredUser(userId: string, input: UpdateMeInput): CurrentUser | null {
  const user = findUserById(userId);
  if (!user) return null;
  Object.assign(user, input);
  return toCurrentUser(user);
}
