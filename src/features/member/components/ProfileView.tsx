"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar, Button, EmptyState, Skeleton } from "@/components/ui";
import { formatCredit } from "@/lib/credit";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { GradeBadge } from "./GradeBadge";
import { ChargeCreditModal } from "./ChargeCreditModal";
import { CreditHistory } from "./CreditHistory";
import { cn } from "@/lib/cn";
import { ProModal, isProNow, proDaysLeft } from "./ProModal";
import { ProfileEditModal } from "./ProfileEditModal";
import { ProfileSection } from "./ProfileSection";
import { UsageStatus } from "./UsageStatus";

type Panel = "edit" | "pro" | "charge" | null;

/** 마이페이지 > 내 프로필 본문 */
export function ProfileView() {
  const { data: user, status, error, refetch } = useCurrentUser();
  const [panel, setPanel] = useState<Panel>(null);

  if (status === "pending") {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <EmptyState
        icon="refresh"
        title="내 정보를 불러오지 못했어요"
        description={error.message}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            다시 시도
          </Button>
        }
      />
    );
  }

  if (!user) {
    return (
      <EmptyState
        icon="user"
        title="로그인이 필요해요"
        action={
          <Link
            href="/login"
            className="bg-accent text-on-accent inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold"
          >
            로그인
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-10">
      <section aria-label="내 정보">
        <div className="flex items-center justify-between gap-4">
          <Avatar src={user.profileImageUrl} alt={`${user.nickname ?? "회원"} 프로필 이미지`} size={72} />
          <Button variant="secondary" size="sm" onClick={() => setPanel("edit")}>
            수정
          </Button>
        </div>

        <dl className="mt-6 grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-4 text-sm">
          <dt className="text-sub">닉네임</dt>
          <dd className={cn("min-w-0 truncate font-semibold", !user.nickname && "text-sub font-normal")}> {user.nickname ?? "닉네임이 등록되지 않았어요"}</dd>

          <dt className="text-sub">이메일</dt>
          <dd className="min-w-0 truncate">{user.email}</dd>

          <dt className="text-sub">전화번호</dt>
          <dd className={user.phone ? "" : "text-sub"}>{user.phone ?? "등록된 번호가 없어요"}</dd>

          <dt className="text-sub">회원등급</dt>
          <dd>
            <GradeBadge grade={user.grade} />
            {isProNow(user) && user.proExpiresAt && (
              <span className="text-sub ml-2 text-xs">{proDaysLeft(user.proExpiresAt)}일 남음</span>
            )}
            <button
              type="button"
              onClick={() => setPanel("pro")}
              className="text-sub hover:text-text mt-1.5 block text-xs underline underline-offset-2"
            >
              {isProNow(user) ? "Pro 기간 보기" : "Pro 신청하기"}
            </button>
          </dd>
        </dl>
      </section>

      <ProfileSection title="크레딧">
        <div className="flex items-center justify-between gap-4">
          <p className="text-2xl font-bold tabular-nums">
            {typeof user.creditBalance === "number" ? formatCredit(user.creditBalance) : "-"}
          </p>
          <Button size="sm" onClick={() => setPanel("charge")}>
            충전하기
          </Button>
        </div>
        <p className="text-sub mt-1 text-sm leading-6">
          회의실 · 장비 요금을 크레딧으로 결제해요 (1크레딧 = 1원). 시작 24시간 이상 전에 취소하면
          결제한 크레딧을 모두 돌려받아요.
        </p>
        <h3 className="mt-6 mb-1 text-sm font-semibold">최근 내역</h3>
        <CreditHistory />
      </ProfileSection>

      <ProfileSection title="이용 상태">
        <UsageStatus user={user} />
      </ProfileSection>

      {panel === "edit" && <ProfileEditModal user={user} onClose={() => setPanel(null)} />}
      {panel === "pro" && <ProModal user={user} onClose={() => setPanel(null)} />}
      {panel === "charge" && <ChargeCreditModal onClose={() => setPanel(null)} />}
    </div>
  );
}
