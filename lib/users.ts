// src/lib/users.ts
import bcrypt from "bcryptjs";

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  email: string;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, "passwordHash">;

// 로컬 테스트용 저장소 (실제 서비스에서는 DB 테이블로 교체)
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

export async function createUser(input: {
  username: string;
  password: string;
  name: string;
  email: string;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  const username = input.username.trim();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();

  if (findUserByUsername(username)) {
    return { ok: false, error: "이미 사용 중인 아이디입니다." };
  }
  if (findUserByEmail(email)) {
    return { ok: false, error: "이미 가입된 이메일입니다." };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const newUser: UserRecord = {
    id: crypto.randomUUID(),
    username,
    passwordHash,
    name,
    email,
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