"use client";

import { useState, FormEvent } from "react";
import { validateNickname } from "@/features/member/types";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { PageContainer } from "@/components/layout";
import { ME_QUERY_KEY } from "@/features/member/hooks/useCurrentUser";

type AuthViewMode = "login" | "register" | "find-id" | "find-pw";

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

function checkPhoneClient(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!/^01[016789]\d{7,8}$/.test(digits)) {
    return "올바른 휴대폰 번호(예: 010-1234-5678)를 입력해 주세요.";
  }
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<AuthViewMode>("login");

  // 로그인 / 회원가입 상태
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // 아이디 찾기 상태
  const [findIdEmail, setFindIdEmail] = useState("");
  const [foundUsername, setFoundUsername] = useState<string | null>(null);

  // 비밀번호 찾기(재설정) 상태
  const [findPwEmail, setFindPwEmail] = useState("");
  const [findPwPhone, setFindPwPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function switchView(nextMode: AuthViewMode) {
    setViewMode(nextMode);
    setConfirmPassword("");
    setFoundUsername(null);
    setResetSuccessMessage(null);
    setError(null);
  }

  async function handleLoginOrRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (viewMode === "register") {
      if (password !== confirmPassword) {
        setError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        return;
      }
      const nicknameErr = validateNickname(nickname);
      if (nicknameErr) {
        setError(nicknameErr);
        return;
      }
      const emailErr = checkEmailClient(email);
      if (emailErr) {
        setError(emailErr);
        return;
      }
      const phoneErr = checkPhoneClient(phone);
      if (phoneErr) {
        setError(phoneErr);
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = viewMode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        viewMode === "login"
          ? { username, password }
          : { username, password, confirmPassword, nickname: nickname.trim(), name, email, phone };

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

      if (data.accessToken && typeof window !== "undefined") {
        window.localStorage.setItem("accessToken", data.accessToken);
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

  async function handleFindId(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFoundUsername(null);

    const emailErr = checkEmailClient(findIdEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/find-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: findIdEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "아이디를 찾지 못했습니다.");
        return;
      }

      setFoundUsername(data.username);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResetSuccessMessage(null);

    const emailErr = checkEmailClient(findPwEmail);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const phoneErr = checkPhoneClient(findPwPhone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    if (newPassword.length < 8) {
      setError("새 비밀번호는 8자 이상이어야 합니다.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("새 비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: findPwEmail,
          phone: findPwPhone,
          newPassword,
          confirmNewPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "비밀번호 재설정에 실패했습니다.");
        return;
      }

      setResetSuccessMessage(
        data.message || "비밀번호가 재설정되었습니다. 로그인 탭에서 새 비밀번호로 로그인해 주세요."
      );
      setUsername("");
      setPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  const pageTitle =
    viewMode === "login"
      ? "로그인"
      : viewMode === "register"
        ? "회원가입"
        : viewMode === "find-id"
          ? "아이디 찾기"
          : "비밀번호 찾기";

  return (
    <PageContainer title={pageTitle} width="narrow">
      <div className="mx-auto mt-4 max-w-md rounded-2xl border border-zinc-800 bg-black p-7 text-zinc-100 shadow-xl">
        {/* 상단 모드 전환 탭 */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => switchView("login")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              viewMode === "login"
                ? "bg-white text-black shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => switchView("register")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              viewMode === "register"
                ? "bg-white text-black shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            회원가입
          </button>
        </div>

        {/* 아이디 / 비밀번호 찾기 전환 링크 */}
        <div className="mb-6 flex items-center justify-center gap-3 text-xs text-zinc-400">
          <button
            type="button"
            onClick={() => switchView("find-id")}
            className={`underline-offset-4 hover:text-white hover:underline ${
              viewMode === "find-id" ? "font-semibold text-white underline" : ""
            }`}
          >
            아이디 찾기
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => switchView("find-pw")}
            className={`underline-offset-4 hover:text-white hover:underline ${
              viewMode === "find-pw" ? "font-semibold text-white underline" : ""
            }`}
          >
            비밀번호 찾기
          </button>
        </div>

        {/* 1. 로그인 / 회원가입 폼 */}
        {(viewMode === "login" || viewMode === "register") && (
          <form onSubmit={handleLoginOrRegister} className="space-y-4">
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

            {viewMode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    닉네임
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="2~12자 (한글, 영문, 숫자, _)"
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white focus:outline-none"
                    required
                  />
                </div>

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

                <div>
                  <label className="block text-sm font-semibold text-zinc-200">전화번호</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010-1234-5678"
                    className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
                  />
                  <p className="mt-1.5 text-xs text-zinc-400">
                    비밀번호 찾기 시 본인 확인에 사용됩니다.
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
              {loading ? "처리 중..." : viewMode === "login" ? "로그인" : "회원가입 완료"}
            </button>
          </form>
        )}

        {/* 2. 이메일로 아이디 찾기 폼 */}
        {viewMode === "find-id" && (
          <form onSubmit={handleFindId} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-zinc-200">가입한 이메일</label>
              <input
                type="email"
                required
                value={findIdEmail}
                onChange={(e) => setFindIdEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
              />
            </div>

            {foundUsername && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-3 text-sm text-emerald-200">
                가입된 아이디: <strong className="font-bold text-white">{foundUsername}</strong>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-sm font-medium text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-white py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 disabled:opacity-50"
            >
              {loading ? "조회 중..." : "아이디 찾기"}
            </button>
          </form>
        )}

        {/* 3. 이메일 + 전화번호로 비밀번호 찾기(재설정) 폼 */}
        {viewMode === "find-pw" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-zinc-200">가입한 이메일</label>
              <input
                type="email"
                required
                value={findPwEmail}
                onChange={(e) => setFindPwEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-200">가입한 전화번호</label>
              <input
                type="tel"
                required
                value={findPwPhone}
                onChange={(e) => setFindPwPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-200">새 비밀번호</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8자 이상 입력"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-zinc-200">
                새 비밀번호 확인
              </label>
              <input
                type="password"
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="새 비밀번호를 한 번 더 입력"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white"
              />
            </div>

            {resetSuccessMessage && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-3 text-sm text-emerald-200">
                {resetSuccessMessage}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-sm font-medium text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-white py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 disabled:opacity-50"
            >
              {loading ? "재설정 중..." : "비밀번호 재설정"}
            </button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}