import type { CurrentUser, UpdateMeInput } from "../types";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("accessToken");
}

export function withAuthHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  const token = getAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function readError(res: Response) {
  const body = await res.json().catch(() => null);
  return new Error(body?.message ?? `요청에 실패했어요 (${res.status})`);
}

/** 비로그인(401)이면 null */
export async function fetchMe(): Promise<CurrentUser | null> {
  const res = await fetch("/api/members/me", {
    cache: "no-store",
    headers: withAuthHeaders(),
  });

  if (res.status === 401) return null;
  if (!res.ok) throw await readError(res);
  return res.json();
}

export async function updateMe(input: UpdateMeInput): Promise<CurrentUser> {
  const res = await fetch("/api/members/me", {
    method: "PATCH",
    headers: withAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res);
  return res.json();
}