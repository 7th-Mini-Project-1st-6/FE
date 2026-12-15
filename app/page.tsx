// src/app/page.tsx
import Link from "next/link";
import { getSession, clearSessionCookie } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await getSession();

  return (
    <main className="mx-auto mt-12 max-w-md rounded-xl border p-6">
      <h1 className="text-xl font-bold">홈</h1>
      {session ? (
        <div className="mt-4 space-y-2 text-sm">
          <p>
            <strong>이름:</strong> {session.name}
          </p>
          <p>
            <strong>아이디:</strong> {session.username}
          </p>
          <p>
            <strong>이메일:</strong> {session.email}
          </p>
          <form
            action={async () => {
              "use server";
              await clearSessionCookie();
              redirect("/auth");
            }}
            className="pt-4"
          >
            <button
              type="submit"
              className="rounded-md border px-4 py-2 text-sm font-medium"
            >
              로그아웃
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-4 space-y-4 text-sm">
          <p className="text-gray-600">로그인된 사용자가 없습니다.</p>
          <Link
            href="/auth"
            className="inline-block rounded-md bg-black px-4 py-2 font-medium text-white"
          >
            로그인 / 회원가입으로 이동
          </Link>
        </div>
      )}
    </main>
  );
}