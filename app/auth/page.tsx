"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Mode = "login" | "register";

const ALLOWED_DOMAINS = new Set([
  "gmail.com",
  "naver.com",
  "daum.net",
  "hanmail.net",
  "kakao.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
]);

function checkEmailClient(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  const regex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  if (!regex.test(normalized)) {
    return "올바른 이메일 형식(예: user@gmail.com, user@naver.com)을 입력해 주세요.";
  }
  const domain = normalized.split("@")[1];
  if (!ALLOWED_DOMAINS.has(domain)) {
    return `허용되지 않는 도메인(${domain})입니다. gmail.com, naver.com 등을 입력해 주세요.`;
  }
  return null;
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      const emailErr = checkEmailClient(email);
      if (emailErr) {
        setError(emailErr);
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { username, password }
          : { username, password, name, email };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "처리에 실패했습니다.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-bold text-gray-900">
            오피스 공용공간 대여 시스템
          </Link>
          <Link
            href="/"
            className="rounded-lg border px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
          >
            홈으로
          </Link>
        </div>
      </header>

      <main className="mx-auto mt-10 max-w-md rounded-xl border bg-white p-6 shadow-sm">
        <div className="mb-6 flex gap-2 rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 text-sm font-medium ${
              mode === "login" ? "bg-white shadow" : "text-gray-600"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 text-sm font-medium ${
              mode === "register" ? "bg-white shadow" : "text-gray-600"
            }`}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">아이디</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="4자 이상 입력"
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">비밀번호</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8자 이상 입력"
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>

          {mode === "register" && (
            <>
              <div>
                <label className="block text-sm font-medium">이름</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="홍길동"
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium">이메일</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com 또는 example@naver.com"
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  gmail.com, naver.com 등 정상 이메일 주소를 입력해 주세요.
                </p>
              </div>
            </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-black py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading
              ? "처리 중..."
              : mode === "login"
                ? "로그인"
                : "회원가입 완료"}
          </button>
        </form>
      </main>
    </div>
  );
}