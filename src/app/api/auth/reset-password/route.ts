// src/app/api/auth/reset-password/route.ts
import { NextResponse } from "next/server";
import { resetPasswordByEmailAndPhone, validateEmailAddress } from "@/lib/users";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const newPassword = String(body.newPassword ?? "");
    const confirmNewPassword = String(body.confirmNewPassword ?? "");

    const emailCheck = validateEmailAddress(email);
    if (!emailCheck.valid) {
      return NextResponse.json({ message: emailCheck.error }, { status: 400 });
    }
    if (!phone) {
      return NextResponse.json({ message: "전화번호를 입력해 주세요." }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { message: "새 비밀번호는 8자 이상이어야 합니다." },
        { status: 400 }
      );
    }
    if (newPassword !== confirmNewPassword) {
      return NextResponse.json(
        { message: "새 비밀번호와 비밀번호 확인이 일치하지 않습니다." },
        { status: 400 }
      );
    }

    const result = await resetPasswordByEmailAndPhone({ email, phone, newPassword });
    if (!result.ok) {
      return NextResponse.json({ message: result.error }, { status: 400 });
    }

    return NextResponse.json(
      { message: "비밀번호가 재설정되었습니다. 새 비밀번호로 로그인해 주세요." },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { message: "비밀번호 재설정 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}