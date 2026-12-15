"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon, IconButton, type IconName } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { GRADE_DESCRIPTION, GRADE_LABEL } from "@/features/member/types";
import { cn } from "@/lib/cn";

const MENU: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/mypage/profile", label: "내 프로필", icon: "user" },
  { href: "/mypage/reservations", label: "예약 현황", icon: "ticket" },
  { href: "/mypage/credits", label: "크레딧 관리", icon: "coin" },
];

type MenuDrawerProps = {
  open: boolean;
  onClose: () => void;
};

/** 헤더의 메뉴(☰) 버튼으로 여는 왼쪽 드로어. 프로필 요약 + 마이페이지 메뉴 */
export function MenuDrawer({ open, onClose }: MenuDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const user = useCurrentUser();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="마이페이지 메뉴"
      className="bg-bg text-text m-0 h-dvh max-h-none w-80 max-w-[85vw] p-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-end px-3 pt-3">
          <IconButton icon="close" label="메뉴 닫기" onClick={onClose} />
        </div>

        {user ? (
          <section className="border-border border-b px-5 pb-5">
            <div className="flex items-center gap-3">
              <span className="bg-surface text-sub flex size-12 items-center justify-center rounded-full">
                <Icon name="user" size={24} />
              </span>
              <div>
                <p className="text-base font-bold">{user.nickname}</p>
                <span
                  className={cn(
                    "mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold",
                    user.grade === "PRO"
                      ? "bg-accent text-on-accent"
                      : "bg-accent-soft text-accent",
                  )}
                >
                  {GRADE_LABEL[user.grade]}
                </span>
              </div>
            </div>
            <p className="text-sub mt-2 text-xs">{GRADE_DESCRIPTION[user.grade]}</p>
            <div className="bg-surface mt-4 flex items-center justify-between rounded-xl px-4 py-3">
              <span className="text-sub text-sm">보유 크레딧</span>
              <span className="text-base font-bold tabular-nums">
                {user.creditBalance.toLocaleString()} C
              </span>
            </div>
            {user.suspendedUntil && (
              <p className="text-danger mt-3 text-sm font-semibold">
                {new Date(user.suspendedUntil).toLocaleDateString("ko-KR")}까지 예약이 제한돼요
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
              로그인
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
      </div>
    </dialog>
  );
}
