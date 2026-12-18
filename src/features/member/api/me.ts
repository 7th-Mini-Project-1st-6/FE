import type { CurrentUser, UpdateMeInput } from "../types";

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

/** 비로그인(401)이면 null */
export async function fetchMe(): Promise<CurrentUser | null> {
  const token =
    typeof window !== "undefined" ? window.localStorage.getItem("accessToken") : null;

  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch("/api/members/me", {
    cache: "no-store",
    headers,
  });

  if (res.status === 401) return null;
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function updateMe(input: UpdateMeInput): Promise<CurrentUser> {
  const res = await fetch("/api/members/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}