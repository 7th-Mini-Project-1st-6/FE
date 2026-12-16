"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { IconButton, Skeleton } from "@/components/ui";
import { useCurrentUser } from "@/features/member/hooks/useCurrentUser";
import { SERVICE_NAME } from "@/lib/site";
import { HeaderSearch } from "./HeaderSearch";
import { MenuDrawer } from "./MenuDrawer";

/** 모든 화면 상단에 고정되는 공통 헤더: 메뉴(☰) · 로고 · 검색창 */
export function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: user, isPending } = useCurrentUser();

  return (
    <header className="border-border bg-bg sticky top-0 z-30 border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-2 sm:gap-4 sm:px-4">
        <div className="flex shrink-0 items-center gap-1">
          <IconButton icon="menu" label="메뉴 열기" onClick={() => setMenuOpen(true)} />
          <Link href="/" className="text-accent px-1 text-lg font-extrabold tracking-tight">
            {SERVICE_NAME}
          </Link>
        </div>

        <Suspense fallback={<Skeleton className="h-11 flex-1 rounded-full" />}>
          <HeaderSearch className="mx-auto w-full max-w-xl flex-1" />
        </Suspense>

        {/* 로고 영역과 폭을 맞춰 검색창을 가운데 둔다 */}
        <div className="hidden w-36 shrink-0 lg:block" />
      </div>
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
