import { NextResponse } from "next/server";
import { findUserByEmail, validateEmailAddress } from "@/lib/users";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();

    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      return NextResponse.json({ message: emailCheck.error }, { status: 400 });
    }

    const user = findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { message: "해당 이메일로 가입된 아이디가 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ username: user.username }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "아이디 찾기 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}