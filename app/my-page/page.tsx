import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, clearSessionCookie } from "@/lib/session";
import { findUserById } from "@/lib/users";

export default async function MyPage() {
  const session = await getSession();
  if (!session) {
    redirect("/auth");
  }

  const user = findUserById(session.userId);
  if (!user) {
    await clearSessionCookie();
    redirect("/auth");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-bold text-gray-900">
            오피스 공용공간 대여 시스템
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              홈으로
            </Link>
            <form
              action={async () => {
                "use server";
                await clearSessionCookie();
                redirect("/");
              }}
            >
              <button
                type="submit"
                className="rounded-lg bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                로그아웃
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <h1 className="text-2xl font-bold text-gray-900">myPage</h1>

        {/* 1. 크레딧 보유수량 / 계정 등급 요약 */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-xs font-medium text-gray-500">크레딧 보유수량</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {user.credits.toLocaleString()} C
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-xs font-medium text-gray-500">계정 등급</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{user.tier}</p>
          </div>

          <div className="rounded-xl border bg-white p-5">
            <p className="text-xs font-medium text-gray-500">진행 중 예약 / 패널티</p>
            <p className="mt-2 text-lg font-bold text-gray-900">
              예약 {user.reservations.length}건 · 패널티 {user.penalties.length}건
            </p>
          </div>
        </section>

        {/* 2. 계정 정보 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-bold text-gray-900">계정 정보</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-gray-500">이름</dt>
              <dd className="mt-1 font-medium text-gray-900">{user.name}</dd>
            </div>
            <div>
              <dt className="text-gray-500">아이디</dt>
              <dd className="mt-1 font-medium text-gray-900">{user.username}</dd>
            </div>
            <div>
              <dt className="text-gray-500">이메일</dt>
              <dd className="mt-1 font-medium text-gray-900">{user.email}</dd>
            </div>
          </dl>
        </section>

        {/* 3. 예약 현황 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-bold text-gray-900">예약 현황</h2>
          {user.reservations.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">예약 내역이 없습니다.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs text-gray-500">
                  <tr>
                    <th className="pb-2">공간명</th>
                    <th className="pb-2">날짜</th>
                    <th className="pb-2">시간</th>
                    <th className="pb-2">사용 크레딧</th>
                    <th className="pb-2">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {user.reservations.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-medium text-gray-900">
                        {item.spaceName}
                      </td>
                      <td className="py-3 text-gray-700">{item.date}</td>
                      <td className="py-3 text-gray-700">{item.timeSlot}</td>
                      <td className="py-3 text-gray-700">{item.usedCredits} C</td>
                      <td className="py-3 font-medium text-gray-900">
                        {item.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 4. 패널티 현황 */}
        <section className="rounded-xl border bg-white p-6">
          <h2 className="text-base font-bold text-gray-900">패널티 현황</h2>
          {user.penalties.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">
              현재 적용된 패널티가 없습니다.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs text-gray-500">
                  <tr>
                    <th className="pb-2">사유</th>
                    <th className="pb-2">발생일</th>
                    <th className="pb-2">차감 크레딧</th>
                    <th className="pb-2">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {user.penalties.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 font-medium text-gray-900">{p.reason}</td>
                      <td className="py-3 text-gray-700">{p.date}</td>
                      <td className="py-3 text-red-600">-{p.deductedCredits} C</td>
                      <td className="py-3 font-medium text-gray-900">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}