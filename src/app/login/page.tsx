"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { PageContainer } from "@/components/layout";
import { ME_QUERY_KEY } from "@/features/member/hooks/useCurrentUser";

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

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("login");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    setConfirmPassword("");
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        return;
      }
      const emailErr = checkEmailClient(email);
      if (emailErr) {
        setError(emailErr);
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { username, password }
          : { username, password, confirmPassword, name, email };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "처리에 실패했습니다.");
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      router.push("/");
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageContainer title={mode === "login" ? "로그인" : "회원가입"} width="narrow">
      <div className="mx-auto mt-4 max-w-md rounded-2xl border border-zinc-800 bg-black p-7 text-zinc-100 shadow-xl">
        <div className="mb-6 flex gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-white text-black shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              mode === "register"
                ? "bg-white text-black shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-zinc-200">아이디</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="4자 이상 입력"
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-zinc-200">비밀번호</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8자 이상 입력"
              className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
            />
          </div>

          {mode === "register" && (
            <>
              <div>
                <label className="block text-sm font-semibold text-zinc-200">
                  비밀번호 확인
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="비밀번호를 한 번 더 입력"
                  className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
                />
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <p className="mt-1.5 text-xs font-medium text-rose-400">
                    비밀번호가 일치하지 않습니다.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-zinc-200">이름</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="홍길동"
                  className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-zinc-200">이메일</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com 또는 example@naver.com"
                  className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
                />
                <p className="mt-1.5 text-xs text-zinc-400">
                  gmail.com, naver.com 등 정상 이메일 주소를 입력해 주세요.
                </p>
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-sm font-medium text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-lg bg-white py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 disabled:opacity-50"
          >
            {loading ? "처리 중..." : mode === "login" ? "로그인" : "회원가입 완료"}
          </button>
        </form>
      </div>
    </PageContainer>
  );
}