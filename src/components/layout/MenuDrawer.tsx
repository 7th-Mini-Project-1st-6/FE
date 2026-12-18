"use client";

import { formatDateTime } from "@/lib/date";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, Icon, IconButton, Skeleton, type IconName } from "@/components/ui";
import { ChargeCreditModal } from "@/features/member/components/ChargeCreditModal";
import { GradeBadge } from "@/features/member/components/GradeBadge";
import { ME_QUERY_KEY, useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { isSuspended } from "@/features/member/types";
import { formatCredit } from "@/lib/credit";

const MENU: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/mypage/profile", label: "내 프로필", icon: "user" },
  { href: "/mypage/reservations", label: "예약 현황", icon: "ticket" },
];

type MenuDrawerProps = {
  open: boolean;
  onClose: () => void;
};

/** 헤더의 메뉴(☰) 버튼으로 여는 왼쪽 드로어. 프로필 요약 + 마이페이지 메뉴 */
export function MenuDrawer({ open, onClose }: MenuDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isPending } = useCurrentUser();
  const [charging, setCharging] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function handleLogout() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("accessToken");
    } 

    queryClient.setQueryData(ME_QUERY_KEY, null);
    await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    onClose();
    router.push("/");
    router.refresh();
  }

  return (
    <dialog
      ref={ref}
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="마이페이지 메뉴"
      className="bg-bg text-text m-0 h-dvh max-h-none w-80 max-w-[85vw] p-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-end px-3 pt-3">
          <IconButton icon="close" label="메뉴 닫기" onClick={onClose} />
        </div>

        {isPending ? (
          <section className="border-border space-y-3 border-b px-5 pb-5">
            <Skeleton className="h-12 w-40" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </section>
        ) : user ? (
          <section className="border-border border-b px-5 pb-5">
            <div className="flex items-center gap-3">
              <Avatar src={user.profileImageUrl} alt={`${user.nickname} 프로필 이미지`} />
              <div>
                <p className="text-base font-bold">{user.nickname}</p>
                <GradeBadge grade={user.grade} className="mt-1" />
              </div>
            </div>
            {typeof user.creditBalance === "number" && (
              <div className="bg-surface mt-3 flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm">
                <span className="text-sub">보유 크레딧</span>
                <span className="ml-auto font-semibold tabular-nums">
                  {formatCredit(user.creditBalance)}
                </span>
                <button
                  type="button"
                  onClick={() => setCharging(true)}
                  className="text-accent text-xs font-semibold underline underline-offset-2"
                >
                  충전
                </button>
              </div>
            )}
            {isSuspended(user) && (
              <p className="text-danger mt-3 text-sm font-semibold">
                {formatDateTime(new Date(user.suspendedUntil!))}까지 신규 예약이 제한돼요
              </p>
            )}
          </section>
        ) : (
          <section className="border-border border-b px-5 pb-5">
            <p className="text-sub text-sm">로그인하고 회의실을 예약해 보세요.</p>
            <Link
              href="/login"
              onClick={onClose}
              className="bg-accent text-on-accent mt-3 inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold"
            >
              로그인 / 회원가입
            </Link>
          </section>
        )}

        <nav className="flex-1 px-2 py-3" aria-label="마이페이지">
          <ul>
            {MENU.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="hover:bg-surface flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium"
                >
                  <Icon name={item.icon} className="text-sub" />
                  <span className="flex-1">{item.label}</span>
                  <Icon name="chevronRight" size={16} className="text-sub" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {user && (
          <div className="border-border border-t p-4">
            <button
              type="button"
              onClick={handleLogout}
              className="border-border hover:bg-surface w-full rounded-lg border py-2.5 text-sm font-semibold"
            >
              로그아웃
            </button>
          </div>
        )}
      </div>
      {charging && <ChargeCreditModal onClose={() => setCharging(false)} />}
    </dialog>
  );
}
