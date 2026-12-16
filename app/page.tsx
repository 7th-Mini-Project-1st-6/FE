import { Suspense } from "react";
import Link from "next/link";
import { getSession } from "@/lib/session";

async function AuthHeaderButton() {
  const session = await getSession();

  if (session) {
    return (
      <Link
        href="/my-page"
        className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
      >
        myPage
      </Link>
    );
  }

  return (
    <Link
      href="/auth"
      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-100"
    >
      로그인/회원가입
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-bold text-gray-900">
            오피스 공용공간 대여 시스템
          </Link>

          <nav className="flex items-center gap-3">
            <Suspense
              fallback={
                <div className="h-9 w-24 animate-pulse rounded-lg bg-gray-100" />
              }
            >
              <AuthHeaderButton />
            </Suspense>
          </nav>
        </div>
      </header>

      {/* 메인 공간 안내 영역 */}
      <main className="mx-auto max-w-5xl px-6 py-12">
        <section className="rounded-2xl border bg-white p-8 shadow-sm">
          <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
            오피스 공용공간 대여 시스템
          </span>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            회의실·라운지·세미나룸을 간편하게 예약하세요
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            보유 크레딧을 사용해 공용 오피스 공간을 시간 단위로 대여할 수 있습니다.
            예약 내역과 크레딧·등급·패널티 현황은 우측 상단{" "}
            <strong>myPage</strong>에서 확인하세요.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border p-4">
              <h2 className="font-semibold text-gray-900">작은 회의실</h2>
              <p className="mt-1 text-xs text-gray-500">소규모 팀 미팅</p>
              <p className="mt-3 text-sm font-medium text-gray-800">시간당 3 크레딧</p>
            </div>
            <div className="rounded-xl border p-4">
              <h2 className="font-semibold text-gray-900">중간 회의실</h2>
              <p className="mt-1 text-xs text-gray-500">중간 규모의 팀 미팅</p>
              <p className="mt-3 text-sm font-medium text-gray-800">시간당 5 크레딧</p>
            </div>
            <div className="rounded-xl border p-4">
              <h2 className="font-semibold text-gray-900">대형 회의실</h2>
              <p className="mt-1 text-xs text-gray-500">대규모 팀 미팅</p>
              <p className="mt-3 text-sm font-medium text-gray-800">시간당 10 크레딧</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}