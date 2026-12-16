import { NextResponse } from "next/server";
import { createUser, validateEmailAddress } from "@/lib/users";
import { setSessionCookie } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");
    const confirmPassword = String(body.confirmPassword ?? "");
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();

    if (username.length < 4) {
      return NextResponse.json(
        { error: "아이디는 4자 이상이어야 합니다." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "비밀번호는 8자 이상이어야 합니다." },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "비밀번호와 비밀번호 확인이 일치하지 않습니다." },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        { error: "이름을 입력해 주세요." },
        { status: 400 }
      );
    }

    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      return NextResponse.json(
        { error: emailCheck.error },
        { status: 400 }
      );
    }

    const result = await createUser({ username, password, name, email });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    await setSessionCookie(result.user);
    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "요청을 처리하는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}