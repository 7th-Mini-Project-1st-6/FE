const DEFAULT_BACKEND_URL = "http://localhost:8080";

export function getBackendBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, "") ||
    DEFAULT_BACKEND_URL
  );
}

export async function backendFetch<T>(
  path: string,
  init?: RequestInit & { userId?: number | string }
): Promise<T> {
  const baseUrl = getBackendBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(init?.headers);

  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (init?.userId !== undefined) {
    headers.set("X-User-Id", String(init.userId));
  }

  const res = await fetch(`${baseUrl}${normalizedPath}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(
      errBody?.message || `백엔드 요청 실패 (${res.status} ${normalizedPath})`
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}